// Requires Node 18+ and Playwright installed in the development environment.
// CHROMIUM_PATH=/usr/bin/chromium node tests/browser.cjs
const { chromium }=require('playwright');
const assert=require('node:assert/strict');
const http=require('node:http');
const fs=require('node:fs/promises');
const path=require('node:path');
const base=path.resolve(__dirname,'..');
const types={'.html':'text/html','.js':'text/javascript','.css':'text/css','.webmanifest':'application/manifest+json','.png':'image/png'};
const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/other/'){res.setHeader('content-type','text/html');return res.end('<html><title>Other app</title></html>');}
  if(!url.pathname.startsWith('/qinterval/')){res.statusCode=404;return res.end('Not found');}
  const relative=url.pathname.slice('/qinterval/'.length)||'index.html';
  const file=path.resolve(base,relative);if(!file.startsWith(base+path.sep)){res.statusCode=403;return res.end();}
  try{const data=await fs.readFile(file);res.setHeader('content-type',types[path.extname(file)]||'application/octet-stream');res.end(data);}catch{res.statusCode=404;res.end();}
});
async function main(){
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const url=`http://127.0.0.1:${server.address().port}/qinterval/`;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,headless:true,args:['--no-sandbox']});
  try{
    const ctx=await browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,timezoneId:'Europe/Madrid'});
    const page=await ctx.newPage();
    const errors=[];page.on('pageerror',err=>errors.push(err.message));
    await page.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));
    await page.goto(url.replace('/qinterval/','/other/'));
    await page.evaluate(()=>caches.open('another-miniapp-cache'));
    await page.goto(url);
    await page.waitForFunction(()=>navigator.serviceWorker.controller!==null);
    await page.locator('#offline').waitFor({state:'visible'});
    assert.equal(await page.locator('#months button').count(),12);
    assert.equal(await page.locator('#result-main').innerText(),'—');
    assert.equal(await page.locator('[data-date="2026-12-24"]').isDisabled(),true);
    await page.locator('[data-month="10"]').click();
    await page.locator('[data-date="2026-10-15"]').click();
    assert.equal(await page.locator('#result-main').innerText(),'Q9+6');
    assert.equal(await page.locator('#result-extra').innerText(),'Desde 15/10/2026');
    assert.equal(await page.locator('#date-input').inputValue(),'15/10');
    await page.locator('#date-input').fill('1512');
    assert.equal(await page.locator('#result-main').innerText(),'Q1+1');
    assert.equal(await page.locator('[data-date="2026-12-15"]').getAttribute('aria-pressed'),'true');
    await page.locator('#date-input').fill('31/02');
    assert.equal(await page.locator('#result-main').innerText(),'—');
    assert.equal(await page.locator('#date-error').isVisible(),true);
    await page.locator('#date-input').fill('23/12');
    assert.equal(await page.locator('#result-main').innerText(),'Q0');
    await page.locator('#date-input').fill('15/10');
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'elapsed-mobile.png'),fullPage:true});
    await page.locator('[data-mode="next"]').click();
    await page.locator('[data-weeks="12"]').click();
    assert.equal(await page.locator('#result-main').innerText(),'17/03/2027');
    assert.equal(await page.locator('#interval-input').inputValue(),'12');
    await page.locator('#interval-input').fill('8+3');
    assert.equal(await page.locator('#result-main').innerText(),'20/02/2027');
    assert.match(await page.locator('#result-detail').innerText(),/Q8\+3/);
    await page.locator('#interval-input').fill('8+7');
    assert.equal(await page.locator('#interval-error').isVisible(),true);
    assert.equal(await page.locator('#result-main').innerText(),'—');
    await page.locator('#interval-input').fill('2');
    assert.equal(await page.locator('#result-main').innerText(),'06/01/2027');
    assert.match(await page.locator('#result-holiday').innerText(),/Reyes/);
    assert.equal(await page.locator('.cell.selected').innerText(),'6');
    await page.locator('[data-lang="ca"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'ca');
    assert.match(await page.locator('#result-holiday').innerText(),/Reis/);
    await page.locator('[data-lang="en"]').click();
    assert.equal(await page.locator('html').getAttribute('lang'),'en');
    assert.match(await page.locator('#result-holiday').innerText(),/Epiphany/);
    if(process.env.SCREENSHOT_DIR)await page.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'next-mobile.png'),fullPage:true});
    const bounds=await page.evaluate(()=>({vw:innerWidth,sw:document.documentElement.scrollWidth}));assert.equal(bounds.vw,bounds.sw);
    await page.locator('[data-mode="elapsed"]').click();assert.equal(await page.locator('#result-main').innerText(),'Q9+6');
    await page.clock.setFixedTime(new Date('2027-01-10T12:00:00+01:00'));
    await page.reload();await page.locator('[data-lang="es"]').click();
    await page.locator('[data-month="12"]').click();
    assert.match(await page.locator('#calendar-title').innerText(),/2026/);
    await page.locator('[data-date="2026-12-15"]').click();assert.equal(await page.locator('#result-main').innerText(),'Q3+5');
    await page.locator('[data-month="1"]').click();
    assert.match(await page.locator('#calendar-title').innerText(),/2027/);
    assert.equal(await page.locator('[data-date="2027-01-15"]').isDisabled(),true);
    await page.locator('#date-input').fill('29/02/2024');assert.match(await page.locator('#calendar-title').innerText(),/2024/);
    assert.equal(await page.locator('#holiday-note').isVisible(),true);
    // Offline: isolated app cache; foreign same-origin cache remains untouched.
    const names=await page.evaluate(()=>caches.keys());assert(names.includes('another-miniapp-cache'));assert(names.includes('qinterval-shell-v0.1.0'));
    await page.locator('[data-lang="ca"]').click();
    await ctx.setOffline(true);await page.reload();
    await page.locator('#offline').waitFor({state:'visible'});
    assert.equal(await page.locator('html').getAttribute('lang'),'ca');
    assert.equal(await page.locator('#date-input').inputValue(),'');
    await page.locator('[data-mode="next"]').click();await page.locator('[data-weeks="4"]').click();
    assert.equal(await page.locator('#result-main').innerText(),'07/02/2027');
    assert.deepEqual(errors,[]);
    await ctx.close();
    const desktop=await browser.newContext({viewport:{width:1280,height:800},timezoneId:'Europe/Madrid'});
    const p=await desktop.newPage(); await p.clock.setFixedTime(new Date('2026-12-23T12:00:00+01:00'));await p.goto(url);
    await p.locator('[data-month="10"]').click();await p.locator('[data-date="2026-10-15"]').click();
    assert.equal(await p.locator('#result-main').innerText(),'Q9+6');
    if(process.env.SCREENSHOT_DIR)await p.screenshot({path:path.join(process.env.SCREENSHOT_DIR,'elapsed-desktop.png'),fullPage:true});
    await p.setViewportSize({width:320,height:640});
    const b=await p.evaluate(()=>({vw:innerWidth,sw:document.documentElement.scrollWidth}));assert.equal(b.vw,b.sw);
    await desktop.close();
    console.log('PASS: desktop/mobile, both modes, manual inputs, dates, languages, holidays, offline reload, cache isolation, 320px layout.');
  }finally{await browser.close();}
}
main().catch(e=>{console.error(e);process.exitCode=1;}).finally(()=>server.close());
