const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');
const {organizerEnvironment} = require('./organizer-mock.cjs');

async function main() {
  const browser = await chromium.launch({
    executablePath: process.env.GOAT_FX_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless: true
  });
  const audit = process.env.GOAT_FX_RADIUS_AUDIT;
  const samples = [];
  try {
    const env = organizerEnvironment();
    env.footage('clip.mov');
    env.footage('artwork.png');
    env.folder('Protected files');
    env.context.$.global = {};
    vm.runInContext(fs.readFileSync('dist/cep/GoatFX/host.jsx','utf8'), env.context);
    const page = await browser.newPage({viewport:{width:1040,height:1000}, deviceScaleFactor:3, reducedMotion:'reduce'});
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await page.exposeFunction('__testEvalScript', script => vm.runInContext(script, env.context));
    await page.addInitScript(() => {
      window.__adobe_cep__ = {
        getHostEnvironment: () => JSON.stringify({appId:'AEFT'}),
        getSystemPath: () => '/mock',
        evalScript: (script, callback) => window.__testEvalScript(script).then(callback)
      };
      window.cep_node = {require: () => ({
        wifiAddress: async () => ({host:'192.168.1.146', isAvailable:() => true}),
        start: async () => ({
          url:'http://192.168.1.146:56522/6b4f913059063a7e3c8725906e5a43fa5446295399fcdb2/',
          error:() => null, connected:() => false, stop:async () => {}
        })
      })};
    });
    await page.goto(pathToFileURL(path.resolve('dist/cep/GoatFX/index.html')).href);
    const quick = page.locator('#view-quick-actions');
    const phone = page.locator('#iphone-preview');
    const menu = page.getByRole('listbox');
    const nav = page.locator('#navigation');
    const settle = () => page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))));
    async function capture(state, locator, filename) {
      if (audit && locator) {
        await locator.scrollIntoViewIfNeeded();
        await locator.screenshot({path:path.join(audit, filename)});
      }
      await settle();
      const items = await page.evaluate(() => GoatFXConcentric.quick.inventory().map(({node, rect, ...item}) => ({
        ...item, label:node && (node.getAttribute('aria-label') || node.getAttribute('title') ||
          (node.matches('button,summary,.dropdown-option,.badge') ? node.textContent.trim() : ''))
      })));
      samples.push({state, items});
      if (audit) fs.writeFileSync(path.join(audit,'measurements.json'), JSON.stringify(samples, null, 2));
      return items;
    }
    await quick.waitFor();
    assert.deepEqual(await page.evaluate(() =>
      [4,5,6,12,18,24].map(d => GoatFXConcentric.radius(12,12,d,0,100,100))), [8,7,6,6,9,12]);
    assert.deepEqual(await page.evaluate(() => [
      GoatFXConcentric.radius(0,20,4,4,80,14),
      GoatFXConcentric.radius(20,14,5,2,100,100),
      GoatFXConcentric.radius(20,14,2,18,100,100)
    ]), [7,15,10]);

    await capture('Default at 1040 px', quick.locator('.shortcut-grid'), '01-shortcuts.png');
    await quick.locator('.auto-save-settings summary').click();
    await capture('Auto Save settings', quick.locator('.auto-save-card'), '02-auto-save.png');
    await quick.locator('.auto-save-settings summary').click();

    await quick.getByRole('button',{name:'Zoom Loop',exact:true}).click();
    const zoomInput = quick.locator('[data-key="zoomFrom"]');
    await zoomInput.waitFor();
    const zoom = await capture('Zoom Loop with focus', zoomInput.locator('xpath=ancestor::section[1]'), '03-zoom-focus.png');
    const apply = zoom.find(item => item.label === 'Add repeating zoom keyframes from the current playhead. Undo once to restore.');
    assert.equal(apply.preserved, 'pill or circle');
    assert.deepEqual(apply.radii, apply.old);
    const focus = zoom.find(item => item.element === 'Focus ring');
    assert(focus);
    assert.deepEqual(focus.radii, focus.parentRadii.map(pair => pair.map(value => value + 5)));
    const outline = await zoomInput.evaluate(node => {
      const style = getComputedStyle(node);
      return {width:style.outlineWidth, offset:style.outlineOffset, color:style.outlineColor, shadow:style.boxShadow};
    });
    assert.equal(outline.width, '2px');
    assert.equal(outline.offset, '3px');
    assert.notEqual(outline.color, 'rgba(0, 0, 0, 0)');
    assert.equal(outline.shadow, 'none');
    assert.equal(await page.locator('.concentric-focus-ring').count(), 0);
    await quick.getByRole('button',{name:'Zoom Loop',exact:true}).click();

    await quick.getByRole('button',{name:'Organize Project',exact:true}).click();
    await quick.getByText('Protected folders (1)',{exact:true}).click();
    await quick.getByRole('button',{name:'Review organization',exact:true}).click();
    await quick.getByText('Review every move',{exact:true}).click();
    await capture('Organizer with review and checkboxes', quick.locator('#organizer'), '04-organizer.png');
    await quick.locator('#organizer-scope').click();
    await menu.waitFor();
    const dropdown = await capture('Organizer scope dropdown', menu, '05-menu.png');
    const options = dropdown.filter(item => item.element.startsWith('#goat-fx-option-'));
    assert.deepEqual(options[0].paired, [true,true,false,false]);
    assert.deepEqual(options[1].paired, [false,false,true,true]);
    assert.deepEqual(options[0].radii[0], [18,18]);
    assert.deepEqual(options[1].radii[2], [18,18]);
    await quick.locator('#organizer-scope').press('Escape');
    await quick.getByText('Customize shortcuts',{exact:true}).click();
    await capture('Customize shortcuts', quick.getByText('Customize shortcuts',{exact:true}).locator('..'), '06-customize.png');

    await quick.getByRole('button',{name:'Phone Preview',exact:true}).click();
    await phone.getByRole('button',{name:'Start preview'}).waitFor({timeout:3000});
    assert.equal(await phone.locator('#phone-badge').textContent(),'Off');
    assert.equal(await phone.locator('.iphone-preview-device').evaluate(node =>
      getComputedStyle(node, '::before').borderRadius), '3px');
    await phone.getByRole('button',{name:'Start preview'}).click();
    const qr = phone.locator('#iphone-preview-qr');
    await qr.waitFor();
    assert.equal(await qr.getAttribute('alt'), 'Phone preview pairing QR code');
    assert(await phone.getByText('Scan with your phone camera',{exact:true}).isVisible());
    assert(await phone.getByLabel('Phone preview URL',{exact:true}).isVisible());
    await page.waitForFunction(() => document.querySelector('#iphone-preview-qr').naturalWidth > 0);
    const pairing = await capture('Phone pairing at 1040 px', phone.locator('#iphone-preview-pairing'), '07-qr-wide.png');
    const qrCorners = pairing.find(item => item.element === '#iphone-preview-qr');
    assert.equal(await phone.locator('#phone-badge').textContent(),'Pairing');
    assert.equal(qrCorners.radii[2][0],qrCorners.radii[3][0],'Bottom corners stay symmetric');
    assert(qrCorners.radii.every(pair=>pair[0]>0&&pair[0]<=16),'Keep the QR quiet zone clear');
    assert.equal(await qr.evaluate(node => getComputedStyle(node).borderTopRightRadius), '12px');
    assert.equal((await qr.boundingBox()).width, 144);
    await phone.locator('#iphone-preview-edge').hover();
    const tooltip = page.getByRole('tooltip');
    await tooltip.waitFor();
    await capture('Phone resolution tooltip', tooltip, '08-tooltip.png');
    await page.mouse.move(0,0);
    for (const width of [480, 320, 240]) {
      await page.setViewportSize({width,height:1000});
      const narrow = await capture('Phone pairing at ' + width + ' px', phone.locator('#iphone-preview-pairing'), '09-qr-' + width + '.png');
      const qrEntry = narrow.find(item => item.element === '#iphone-preview-qr');
      assert(qrEntry.radii.every(pair => pair[0] >= 0 && pair[0] <= (qrEntry.own[0][0] + 1)));
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    }

    await page.emulateMedia({reducedMotion:'no-preference'});
    const pairingClose = await phone.locator('#iphone-preview-pairing').evaluate(async node => {
      const toggle = document.getElementById('iphone-preview-toggle');
      toggle.click();
      const animation = node.getAnimations().find(item => item.effect.getKeyframes().some(frame => frame.height));
      const hasImageDuringClose = !!node.querySelector('img').getAttribute('src');
      animation.finish();
      await Promise.resolve();
      return {hasImageDuringClose, hidden:node.hidden, hasImageAfterClose:node.querySelector('img').hasAttribute('src')};
    });
    assert.deepEqual(pairingClose, {hasImageDuringClose:true, hidden:true, hasImageAfterClose:false});
    await page.emulateMedia({reducedMotion:'reduce'});
    await nav.getByRole('button',{name:'Comps',exact:true}).click();
    await page.locator('[data-key=compFormat]').click();
    await menu.waitFor();
    await settle();
    assert.equal(await page.evaluate(() => GoatFXConcentric.quick.inventory().length), 0);
    assert.equal(await menu.getByRole('option').first().evaluate(node => node.style.borderRadius), '');
    assert.equal(await page.locator('#view-comps .surface').first().evaluate(node => node.style.borderRadius), '');
    assert.equal(await page.locator('.concentric-focus-ring').isVisible(), false);
    assert.deepEqual(errors, []);
    console.log('PASS: corner formula, Quick Actions panels and popups, exact focus offset, responsive QR, and Comps isolation.');
  } finally {
    await browser.close();
  }
}
main().catch(error => { console.error(error); process.exitCode = 1; });
