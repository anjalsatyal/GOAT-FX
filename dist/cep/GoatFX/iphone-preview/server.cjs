'use strict';

const {execFile} = require('child_process');
const {randomBytes, timingSafeEqual} = require('crypto');
const fs = require('fs').promises;
const http = require('http');
const net = require('net');
const os = require('os');
const path = require('path');
const {promisify} = require('util');
const frames = require('./frames.cjs');

const run = promisify(execFile);
const viewerFiles = {
    '': ['viewer.html', 'text/html; charset=utf-8'],
    'viewer.js': ['viewer.js', 'text/javascript; charset=utf-8']
};

function addresses(device) {
    return (os.networkInterfaces()[device] || [])
        .filter(entry => (entry.family === 'IPv4' || entry.family === 4) && !entry.internal)
        .map(entry => entry.address);
}

async function wifiAddress() {
    let stdout;
    try {
        ({stdout} = await run('/usr/sbin/networksetup', ['-listallhardwareports'], {
            env: {...process.env, LC_ALL: 'C'}, timeout: 3000
        }));
    } catch (error) {
        throw new Error('Could not identify the Mac’s Wi-Fi interface.');
    }
    const match = /^Hardware Port: (?:Wi-Fi|AirPort)\r?\nDevice: (\w+)$/m.exec(stdout);
    const device = match && match[1];
    const host = device && addresses(device)[0];
    if (!host) throw new Error('Connect the Mac to Wi-Fi with an IPv4 address and try again.');
    return {host, isAvailable: () => addresses(device).includes(host)};
}

async function start(host, port = 0, ipcDirectory, settings = {edge: 1280, quality: 70}) {
    if (!net.isIPv4(host) || host === '0.0.0.0') throw new Error('A specific local IPv4 address is required.');
    const assets = await Promise.all(Object.entries(viewerFiles).map(async ([route, [file, type]]) =>
        [route, {body: await fs.readFile(path.join(__dirname, file)), type}]));
    const responses = new Map(assets);
    const token = randomBytes(24);
    let localHost;
    let lastActivity = 0;
    let stopping = false;
    const sockets = new Set();
    const waiting = new Set();
    let sequence = 0;
    let latest = null;
    let feed, failure, stopped;

    function publish(frame) {
        if (!frame && !latest) return;
        latest = frame;
        sequence++;
        for (const send of waiting) send();
    }

    function serveFrame(request, response) {
        lastActivity = Date.now();
        const after = new URL(request.url, 'http://' + localHost).searchParams.get('after');
        let timer;
        const forget = () => {
            clearTimeout(timer);
            waiting.delete(send);
        };
        const send = () => {
            forget();
            response.setHeader('X-Preview-Sequence', String(sequence));
            if (after === String(sequence) || !latest) {
                response.writeHead(204, {'X-Preview-State': latest ? 'unchanged' : 'empty'}).end();
            } else {
                response.writeHead(200, {'Content-Type': 'image/jpeg', 'Content-Length': latest.length}).end(latest);
            }
        };
        if (after !== String(sequence)) {
            send();
            return;
        }
        timer = setTimeout(send, 1000);
        waiting.add(send);
        response.once('close', forget);
    }

    const server = http.createServer({maxHeaderSize: 8192}, (request, response) => {
        response.setHeader('Cache-Control', 'no-store');
        response.setHeader('Referrer-Policy', 'no-referrer');
        response.setHeader('X-Content-Type-Options', 'nosniff');
        response.setHeader('X-Frame-Options', 'DENY');
        response.setHeader('Content-Security-Policy',
            "default-src 'none'; img-src 'self' blob:; script-src 'self'; connect-src 'self'; style-src 'unsafe-inline'; frame-ancestors 'none'; base-uri 'none'");

        const {origin, host: requestHost, 'sec-fetch-site': fetchSite} = request.headers;
        if (requestHost !== localHost || (origin && origin !== 'http://' + localHost) ||
            (fetchSite && fetchSite !== 'none' && fetchSite !== 'same-origin')) {
            response.writeHead(403).end();
            return;
        }
        if (request.method !== 'GET') {
            response.writeHead(405, {Allow: 'GET'}).end();
            return;
        }
        if (request.headers['transfer-encoding'] ||
            (request.headers['content-length'] && request.headers['content-length'] !== '0')) {
            response.writeHead(400, {Connection: 'close'}).end();
            return;
        }

        const route = /^\/([a-f0-9]{48})\/([a-z.]*)(?:\?[^#]*)?$/.exec(request.url);
        if (!route || !timingSafeEqual(Buffer.from(route[1], 'hex'), token)) {
            response.writeHead(404).end();
            return;
        }
        if (route[2] === 'frame.jpg') {
            serveFrame(request, response);
            return;
        }

        const asset = responses.get(route[2]);
        if (!asset) {
            response.writeHead(404).end();
            return;
        }
        response.writeHead(200, {'Content-Type': asset.type, 'Content-Length': asset.body.length}).end(asset.body);
    });
    server.maxConnections = 16;
    server.headersTimeout = 5000;
    server.requestTimeout = 5000;
    server.keepAliveTimeout = 2000;
    server.setTimeout(5000, socket => socket.destroy());
    server.on('connection', socket => {
        sockets.add(socket);
        socket.once('close', () => sockets.delete(socket));
    });
    function serverFailed(error) {
        failure = error;
        if (feed) stop();
    }
    try {
        await new Promise((resolve, reject) => {
            server.once('error', reject);
            server.listen({host, port}, () => {
                localHost = host + ':' + server.address().port;
                server.removeListener('error', reject);
                resolve();
            });
        });
        server.on('error', serverFailed);
        feed = await frames.open(publish, ipcDirectory, settings);
        if (failure) throw failure;
    } catch (error) {
        if (server.listening || feed) await stop();
        throw error;
    }

    function stop() {
        if (stopping) return stopped;
        stopping = true;
        stopped = Promise.all([
            new Promise(resolve => server.close(resolve)),
            feed ? feed.close() : Promise.resolve()
        ]);
        for (const socket of sockets) socket.destroy();
        return stopped;
    }

    return {
        url: 'http://' + localHost + '/' + token.toString('hex') + '/',
        connected: () => !stopping && Date.now() - lastActivity < 6000,
        hasFrame: () => latest !== null,
        hasProducer: () => feed.hasProducer(),
        setEncoding: settings => feed.setEncoding(settings),
        error: () => failure,
        stop
    };
}

module.exports = {start, wifiAddress};
