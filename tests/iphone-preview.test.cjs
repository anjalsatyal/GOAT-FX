'use strict';

const assert = require('node:assert/strict');
const {spawn} = require('node:child_process');
const {once} = require('node:events');
const fs = require('node:fs/promises');
const http = require('node:http');
const net = require('node:net');
const path = require('node:path');
const test = require('node:test');
const {start} = require('../cep/iphone-preview/server.cjs');

async function temporaryIPC(t) {
    const directory = await fs.mkdtemp('/tmp/goatfx-test-');
    t.after(() => fs.rm(directory, {recursive: true, force: true}));
    return directory;
}

function packet(jpeg) {
    const header = Buffer.alloc(4);
    header.writeUInt32BE(jpeg.length);
    return Buffer.concat([header, jpeg]);
}

function request(url, options) {
    return new Promise((resolve, reject) => {
        const req = http.request(url, options, response => {
            const chunks = [];
            response.on('data', chunk => chunks.push(chunk));
            response.on('end', () => resolve({
                status: response.statusCode,
                headers: response.headers,
                body: Buffer.concat(chunks)
            }));
            response.on('error', reject);
        });
        req.on('error', reject);
        req.end();
    });
}

test('the phone page and JPEG require the same session token and reject cross-origin requests', async t => {
    const directory = await temporaryIPC(t);
    const session = await start('127.0.0.1', 0, directory);
    t.after(() => session.stop());
    const base = new URL(session.url).origin;
    assert.equal(session.connected(), false);

    const page = await request(session.url);
    assert.equal(page.status, 200);
    assert.match(page.body.toString(), /GOAT FX iPhone Preview/);
    assert.equal(page.headers['cache-control'], 'no-store');
    const waiting = await request(session.url + 'frame.jpg');
    assert.equal(waiting.status, 204);
    assert.equal(waiting.headers['x-preview-state'], 'empty');
    assert.equal(session.connected(), true);

    assert.equal((await request(base + '/')).status, 404);
    assert.equal((await request(base + '/' + 'a'.repeat(48) + '/frame.jpg')).status, 404);
    assert.equal((await request(session.url + 'frame.jpg', {method: 'POST'})).status, 405);
    assert.equal((await request(session.url, {headers: {Origin: 'https://example.invalid'}})).status, 403);
    assert.equal((await request(session.url, {headers: {'Sec-Fetch-Site': 'cross-site'}})).status, 403);
    assert.equal((await request(session.url, {headers: {Host: 'example.invalid'}})).status, 403);
});

test('stop releases the port, and restarting invalidates the previous URL', async t => {
    const directory = await temporaryIPC(t);
    const first = await start('127.0.0.1', 0, directory);
    t.after(() => first.stop());
    const port = Number(new URL(first.url).port);
    await assert.rejects(start('127.0.0.1', port, directory), {code: 'EADDRINUSE'});
    await Promise.all([first.stop(), first.stop()]);
    assert.equal(first.connected(), false);
    const next = await start('127.0.0.1', port, directory);
    t.after(() => next.stop());
    assert.notEqual(first.url, next.url);
    assert.equal((await request(first.url)).status, 404);
    assert.equal((await request(next.url)).status, 200);
});

test('split IPC packets wake waiting viewers and older frames are replaced', async t => {
    const directory = await temporaryIPC(t);
    const session = await start('127.0.0.1', 0, directory);
    t.after(() => session.stop());
    const socketPath = await fs.readFile(path.join(directory, 'goatfx-iphone-preview.endpoint'), 'utf8');
    const producer = net.connect(socketPath);
    t.after(() => producer.destroy());
    await once(producer, 'connect');

    const fixture = await fs.readFile(path.join(__dirname, 'fixtures', 'iphone-preview.jpg'));
    const first = packet(fixture);
    const reading = request(session.url + 'frame.jpg?after=0');
    producer.write(first.subarray(0, 2));
    producer.write(first.subarray(2, 163));
    producer.write(first.subarray(163));
    const frame = await reading;
    assert.equal(frame.status, 200);
    assert.equal(frame.headers['content-type'], 'image/jpeg');
    assert.equal(frame.headers['x-preview-sequence'], '1');
    assert.deepEqual(frame.body, fixture);

    producer.write(Buffer.concat([first, first]));
    let latest;
    do {
        latest = await request(session.url + 'frame.jpg?after=' + (latest?.headers['x-preview-sequence'] || '1'));
    } while (latest.headers['x-preview-sequence'] === '2');
    assert.equal(latest.headers['x-preview-sequence'], '3');

    producer.write(Buffer.alloc(4));
    const blank = await request(session.url + 'frame.jpg?after=3');
    assert.equal(blank.status, 204);
    assert.equal(blank.headers['x-preview-state'], 'empty');
    assert.equal(session.hasFrame(), false);
});

test('JPEG settings are validated and delivered to the native socket', async t => {
    const directory = await temporaryIPC(t);
    const session = await start('127.0.0.1', 0, directory, {edge:640, quality:55});
    t.after(() => session.stop());
    const socketPath = await fs.readFile(path.join(directory, 'goatfx-iphone-preview.endpoint'), 'utf8');
    const producer = net.connect(socketPath);
    t.after(() => producer.destroy());
    assert.deepEqual((await once(producer, 'data'))[0], Buffer.from([1, 2, 128, 55]));
    const changed = once(producer, 'data');
    session.setEncoding({edge:1920, quality:95});
    assert.deepEqual((await changed)[0], Buffer.from([1, 7, 128, 95]));
    assert.throws(() => session.setEncoding({edge:1921, quality:95}), /supported resolution/);
});

test('the native encoder delivers JPEGs to the CEP HTTP server', {
    skip: !process.env.GOAT_FX_TEST_SENDER
}, async t => {
    const directory = await temporaryIPC(t);
    const session = await start('127.0.0.1', 0, directory);
    t.after(() => session.stop());
    const producer = spawn(process.env.GOAT_FX_TEST_SENDER, [directory], {stdio:'inherit'});
    t.after(() => producer.kill());
    const exited = once(producer, 'exit');
    const frame = await request(session.url + 'frame.jpg?after=0');
    assert.equal(frame.status, 200);
    assert.equal(frame.body.readUInt16BE(0), 0xffd8);
    assert.equal(frame.body.readUInt16BE(frame.body.length - 2), 0xffd9);
    assert.deepEqual(await exited, [0, null]);
    assert.equal((await request(session.url + 'frame.jpg?after=1')).headers['x-preview-state'], 'empty');
});
