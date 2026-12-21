'use strict';

const {execFile} = require('child_process');
const fs = require('fs').promises;
const net = require('net');
const path = require('path');
const {promisify} = require('util');

const run = promisify(execFile);
const maxJPEG = 4 * 1024 * 1024;

function settingsPacket({edge, quality}) {
    if (![640, 960, 1280, 1920].includes(edge) || ![40, 55, 70, 85, 95].includes(quality)) {
        throw new Error('Choose a supported resolution and JPEG quality.');
    }
    const packet = Buffer.from([1, 0, 0, quality]);
    packet.writeUInt16BE(edge, 1);
    return packet;
}

async function open(publish, directory, settings) {
    let encoding = settingsPacket(settings);
    if (!directory) {
        const {stdout} = await run('/usr/bin/getconf', ['DARWIN_USER_TEMP_DIR'], {timeout: 3000});
        directory = stdout.trim();
    }
    const folder = await fs.mkdtemp(path.join(directory, 'goatfx-'));
    const socketPath = path.join(folder, 'frames');
    const record = path.join(folder, 'endpoint');
    const endpoint = path.join(directory, 'goatfx-iphone-preview.endpoint');
    let producer;
    let stopping = false;
    const server = net.createServer(socket => {
        if (producer || stopping) {
            socket.destroy();
            return;
        }
        producer = socket;
        const header = Buffer.alloc(4);
        let headerBytes = 0;
        let jpeg;
        let offset = 0;
        socket.on('data', chunk => {
            let cursor = 0;
            while (cursor < chunk.length) {
                if (!jpeg) {
                    const count = Math.min(4 - headerBytes, chunk.length - cursor);
                    chunk.copy(header, headerBytes, cursor, cursor + count);
                    cursor += count;
                    headerBytes += count;
                    if (headerBytes < 4) continue;
                    headerBytes = 0;
                    const size = header.readUInt32BE(0);
                    if (size === 0) {
                        publish(null);
                        continue;
                    }
                    if (size < 4 || size > maxJPEG) {
                        socket.destroy();
                        return;
                    }
                    jpeg = Buffer.allocUnsafe(size);
                    offset = 0;
                }
                const count = Math.min(jpeg.length - offset, chunk.length - cursor);
                chunk.copy(jpeg, offset, cursor, cursor + count);
                cursor += count;
                offset += count;
                if (offset === jpeg.length) {
                    if (jpeg.readUInt16BE(0) !== 0xffd8 || jpeg.readUInt16BE(jpeg.length - 2) !== 0xffd9) {
                        socket.destroy();
                        return;
                    }
                    publish(jpeg);
                    jpeg = null;
                }
            }
        });
        socket.on('error', () => socket.destroy());
        socket.once('close', () => {
            producer = null;
            publish(null);
        });
        socket.write(encoding);
    });
    server.on('error', () => { if (producer) producer.destroy(); });

    async function close() {
        stopping = true;
        if (producer) producer.destroy();
        if (server.listening) await new Promise(resolve => server.close(resolve));
        await fs.rm(folder, {recursive: true, force: true});
    }

    try {
        if (Buffer.byteLength(socketPath) >= 104) throw new Error('The preview’s temporary socket path is too long.');
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen(socketPath, () => {
                server.removeListener('error', reject);
                resolve();
            });
        });
        // Publish only a listening socket. The surrounding macOS temporary directory is per-user.
        await fs.writeFile(record, socketPath, {mode: 0o600});
        await fs.rename(record, endpoint);
    } catch (error) {
        await close();
        throw error;
    }
    return {
        close,
        hasProducer: () => Boolean(producer),
        setEncoding(settings) {
            encoding = settingsPacket(settings);
            if (producer) producer.write(encoding);
        }
    };
}

module.exports = {open};
