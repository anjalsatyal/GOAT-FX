// Real Chromium panel layout with mocked After Effects and preview transport.
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');
const {chromium} = require('playwright-core');
const {makeEnvironment} = require('./ae-mock.cjs');

async function main() {
    const browser = await chromium.launch({
        executablePath: process.env.GOAT_FX_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome'
    });
    try {
        const env = makeEnvironment();
        env.context.$.global = {};
        vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx', 'utf8'), env.context);
        const page = await browser.newPage({viewport: {width: 420, height: 800}, reducedMotion: 'reduce'});
        const errors = [];
        page.on('pageerror', error => errors.push(error.message));
        await page.exposeFunction('previewTestEvalScript', script => vm.runInContext(script, env.context));
        await page.addInitScript(() => {
            const mock = window.previewTest = {starts: 0, stops: 0, available: true};
            window.__adobe_cep__ = {
                getHostEnvironment: () => JSON.stringify({appId: 'AEFT'}),
                getSystemPath: () => '/extension',
                evalScript: (script, callback) => window.previewTestEvalScript(script).then(callback)
            };
            window.cep_node = {require: () => ({
                wifiAddress: async () => {
                    if (mock.failure) throw new Error(mock.failure);
                    mock.available = true;
                    return {host: '192.168.1.' + (10 + mock.starts), isAvailable: () => mock.available};
                },
                start: async (host, port, directory, encoding) => {
                    mock.starts++;
                    mock.encoding = encoding;
                    return {
                        url: 'http://' + host + ':52888/' + 'a'.repeat(48) + '/',
                        stop: async () => { mock.stops++; },
                        connected: () => mock.phone,
                        hasProducer: () => mock.producer,
                        hasFrame: () => mock.frame,
                        error: () => null,
                        setEncoding: next => { mock.encoding = next; }
                    };
                }
            })};
            document.execCommand = () => !mock.copyBlocked;
            Object.defineProperty(navigator, 'clipboard', {
                value: {writeText: async () => { if (mock.copyBlocked) throw new Error('Clipboard blocked'); }}
            });
        });

        await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
        const card = page.getByRole('region', {name: 'Preview on iPhone'});
        const start = card.getByRole('button', {name: 'Start preview'});
        const stop = card.getByRole('button', {name: 'Stop preview'});
        const status = card.locator('#iphone-preview-status');
        const pairing = card.locator('#iphone-preview-pairing');
        const url = card.getByLabel('Preview URL', {exact: true});
        const nav = page.locator('#navigation');
        await start.waitFor();
        assert.equal(await status.textContent(), 'Stopped');
        assert(await pairing.isHidden());
        assert.equal(await page.evaluate(() => window.previewTest.starts), 0);
        if (process.env.GOAT_FX_IPHONE_SCREENSHOTS) {
            await card.screenshot({path: '/tmp/goat-fx-iphone-stopped.png'});
        }

        await start.focus();
        await page.keyboard.press('Enter');
        await stop.waitFor();
        assert.equal(await status.textContent(), 'Waiting for phone');
        assert(await stop.evaluate(button => document.activeElement === button));
        assert(await pairing.isVisible());
        await page.waitForFunction(() => document.getElementById('iphone-preview-qr').naturalWidth > 100);

        for (const width of [240, 320, 420, 800]) {
            await page.setViewportSize({width, height: 800});
            assert(await card.evaluate(region => region.scrollWidth <= region.clientWidth + 1),
                'Preview card must fit a ' + width + ' px panel');
            assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
        }
        if (process.env.GOAT_FX_IPHONE_SCREENSHOTS) {
            await card.screenshot({path: '/tmp/goat-fx-iphone-pairing-wide.png'});
            await page.setViewportSize({width: 320, height: 800});
            await card.screenshot({path: '/tmp/goat-fx-iphone-pairing-narrow.png'});
        }

        await card.getByText('Preview settings', {exact: false}).click();
        await card.getByLabel('Resolution · long edge').selectOption('960');
        await card.getByLabel('JPEG quality').selectOption('85');
        assert.equal(await card.locator('#iphone-preview-encoding').textContent(), '960 px · 85% JPEG');
        assert.deepEqual(await page.evaluate(() => window.previewTest.encoding), {edge: 960, quality: 85});

        await page.evaluate(() => { window.previewTest.phone = true; });
        await status.getByText('Waiting for Mercury Transmit', {exact: true}).waitFor();
        await page.evaluate(() => { window.previewTest.producer = true; });
        await status.getByText('Waiting for After Effects', {exact: true}).waitFor();
        await page.evaluate(() => { window.previewTest.frame = true; });
        await status.getByText('Connected', {exact: true}).waitFor();

        const previousURL = await url.inputValue();
        await nav.getByRole('button', {name: 'Comps', exact: true}).click();
        assert.equal(await card.count(), 0);
        await nav.getByRole('button', {name: 'Quick Actions', exact: true}).click();
        assert.equal(await url.inputValue(), previousURL);
        await card.getByRole('button', {name: 'Copy URL'}).click();
        assert(await card.getByRole('button', {name: 'Copied', exact: true}).isVisible());
        await page.evaluate(() => { window.previewTest.copyBlocked = true; });
        await card.getByRole('button', {name: 'Copied', exact: true}).click();
        await card.getByText('Press ⌘C to copy the selected URL.', {exact: true}).waitFor();
        assert(await url.evaluate(input => input.selectionEnd - input.selectionStart === input.value.length));
        await page.evaluate(() => {
            window.previewTest.available = false;
            window.previewTest.phone = false;
        });
        await card.getByText('Wi-Fi changed. Scan the new QR code or copy the new URL.', {exact: true}).waitFor();
        assert.notEqual(await url.inputValue(), previousURL);
        await stop.click();
        await status.getByText('Stopped', {exact: true}).waitFor();
        assert(await pairing.isHidden());
        await page.evaluate(() => { window.previewTest.failure = 'Connect the Mac to Wi-Fi and try again.'; });
        await start.click();
        await status.getByText('Preview unavailable', {exact: true}).waitFor();
        assert(await card.getByText('Connect the Mac to Wi-Fi and try again.', {exact: true}).isVisible());
        assert.equal(env.begins, 0);
        assert.deepEqual(errors, []);
        console.log('PASS: iPhone preview card, docked layout, keyboard start, pairing, settings, navigation, Wi-Fi recovery, and error feedback.');
    } finally {
        await browser.close();
    }
}

main().catch(error => { console.error(error); process.exitCode = 1; });
