const {chromium} = require('playwright-core');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const {pathToFileURL} = require('node:url');
const {makeEnvironment} = require('./ae-mock.cjs');

async function main() {
  const panel = path.resolve(process.env.GOAT_FX_CEP_DIR || 'dist/cep/GoatFX');
  const browser = await chromium.launch({
    executablePath: process.env.GOAT_FX_CHROME || '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    headless:true
  });
  try {
    const env = makeEnvironment();
    env.context.$.global = {};
    vm.runInContext(fs.readFileSync(path.join(panel,'host.jsx'),'utf8'),env.context);
    const page = await browser.newPage({viewport:{width:1040,height:900}});
    const errors = [];
    page.on('pageerror',error => errors.push(error.message));
    await page.exposeFunction('__host', script => vm.runInContext(script,env.context));
    await page.addInitScript(() => {
      window.__adobe_cep__ = {getHostEnvironment:()=>JSON.stringify({appId:'AEFT'}),
        evalScript:(script,callback)=>window.__host(script).then(callback)};
    });
    await page.goto(pathToFileURL(path.join(panel,'index.html')).href);
    const grid = page.locator('.shortcut-grid');
    const nav = page.locator('#navigation');
    const tiles = region => region.locator(':scope > [data-tile-id]');
    const ids = region => tiles(region).evaluateAll(nodes=>nodes.map(node=>node.dataset.tileId));
    await tiles(grid).first().waitFor();
    await page.waitForFunction(()=> !document.querySelector('.shortcut-grid [data-motion-enter]'));
    const start = await ids(grid);
    const originalNav = await ids(nav);
    const from = await tiles(grid).first().boundingBox(), to = await tiles(grid).nth(2).boundingBox();
    await grid.evaluate(node=>{
      node.setPointerCapture=()=>{throw new DOMException('No active capture in host','NotFoundError');};
    });
    await page.mouse.move(from.x+5,from.y+from.height/2);
    await page.mouse.down();
    await page.mouse.move(from.x+from.width/2,from.y+from.height/2);
    await page.waitForTimeout(4500);
    assert.equal(await page.locator('.tile-sort-bar:visible').count(),0);
    await page.getByRole('button',{name:'Done',exact:true}).waitFor();
    await page.mouse.move(to.x+to.width/2,to.y+to.height/2,{steps:8});
    await page.mouse.up();
    const sorted = await ids(grid);
    assert.deepEqual(sorted.slice(0,4),[start[1],start[2],start[0],start[3]]);
    assert.equal(env.begins,0,'Holding and dropping a tile does not call its host action');
    await page.getByRole('button',{name:'Done',exact:true}).click();

    const firstNav = nav.getByRole('button',{name:originalNav[0],exact:true});
    await firstNav.press('Shift+Space');
    await firstNav.press('ArrowDown');
    await firstNav.press('Escape');
    assert.deepEqual((await ids(nav)).slice(0,2),[originalNav[1],originalNav[0]]);
    assert.equal(await page.locator('body').getAttribute('data-workspace'),'Quick Actions');
    await page.reload();
    await tiles(grid).first().waitFor();
    assert.deepEqual(await ids(grid),sorted);
    assert.deepEqual((await ids(nav)).slice(0,2),[originalNav[1],originalNav[0]]);

    const fixed = grid.locator('[data-tile-id="Undo Organization"]');
    await tiles(grid).first().press('Shift+Space');
    const fixedBox = await fixed.boundingBox(), targetBox = await tiles(grid).first().boundingBox();
    await page.mouse.move(fixedBox.x+fixedBox.width/2,fixedBox.y+fixedBox.height/2);
    await page.mouse.down();
    await page.mouse.move(targetBox.x+targetBox.width/2,targetBox.y+targetBox.height/2,{steps:8});
    await page.waitForFunction(()=>document.querySelector('.shortcut-grid [data-tile-id]').dataset.tileId==='Undo Organization');
    await page.keyboard.press('Escape');
    await page.mouse.up();
    assert.deepEqual(await ids(grid),sorted,'Escape cancels an in-progress drag, including a disabled tile');

    const settings = grid.locator('.auto-save-settings summary');
    await settings.evaluate(node=>{
      const rect = node.getBoundingClientRect();
      node.dispatchEvent(new MouseEvent('mousedown',{bubbles:true,button:0,buttons:1,
        clientX:rect.left+4,clientY:rect.top+4}));
    });
    await page.getByRole('button',{name:'Done',exact:true}).waitFor();
    await settings.evaluate(node=>{
      const rect = node.getBoundingClientRect();
      node.dispatchEvent(new MouseEvent('mouseup',{bubbles:true,button:0,clientX:rect.left+4,clientY:rect.top+4}));
    });
    await settings.dispatchEvent('click');
    assert.equal(await settings.evaluate(node=>node.parentElement.open),false);
    await page.getByRole('button',{name:'Done',exact:true}).click();
    await settings.click();
    assert.equal(await settings.evaluate(node=>node.parentElement.open),true,'Short clicks still open Settings');
    await settings.click();

    await page.getByText('Customize shortcuts',{exact:true}).click();
    assert.equal(await page.locator('.custom-row').first().getAttribute('data-shortcut-id'),sorted[0]);
    await page.getByRole('button',{name:'Restore defaults',exact:true}).click();
    await page.waitForFunction(id=>document.querySelector('.shortcut-grid [data-tile-id]').dataset.tileId===id,start[0]);
    await nav.getByRole('button',{name:'Comps',exact:true}).click();
    assert.equal(await page.locator('body').getAttribute('data-workspace'),'Comps');
    assert.deepEqual(errors,[]);
    console.log('PASS: five-second hold, magnetic reorder, shortcut preservation, keyboard reorder, and reload persistence.');
  } finally { await browser.close(); }
}
main().catch(error=>{console.error(error);process.exitCode=1;});
