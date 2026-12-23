const test=require('node:test');const assert=require('node:assert/strict');
const fs=require('node:fs');const path=require('node:path');const vm=require('node:vm');
const root=path.resolve(__dirname,'..');const read=p=>fs.readFileSync(path.join(root,p),'utf8');

test('HTML asset paths and manifest icons exist with the expected sizes',()=>{
  const html=read('index.html');for(const m of html.matchAll(/(?:src|href)="\.\/([^"#]+)"/g))assert(fs.existsSync(path.join(root,m[1])),m[1]);
  const manifest=JSON.parse(read('manifest.webmanifest'));assert.equal(manifest.scope,'./');assert.equal(manifest.start_url,'./');assert.equal(manifest.display,'standalone');
  for(const icon of manifest.icons){const bytes=fs.readFileSync(path.join(root,icon.src));const [w,h]=icon.sizes.split('x').map(Number);assert.equal(bytes.readUInt32BE(16),w);assert.equal(bytes.readUInt32BE(20),h);}
});
test('All visible HTML translations and dynamic dictionary keys are available in all languages',()=>{
  const scope={window:{}};vm.runInNewContext(read('i18n.js'),scope);const m=scope.window.QIntervalI18n;
  const keys=Object.keys(m.es).sort();for(const lang of ['ca','en'])assert.deepEqual(Object.keys(m[lang]).sort(),keys);
  for(const match of read('index.html').matchAll(/data-i18n="([^"]+)"/g))assert(keys.includes(match[1]),match[1]);
  for(const match of read('app.js').matchAll(/\bt\('([^']+)'\)/g))assert(keys.includes(match[1]),match[1]);
  for(const lang of ['es','ca','en']){assert.equal(m[lang].monthLabels.length,12);assert.equal(m[lang].weekdays.length,7);assert.equal(m[lang].weekdayNames.length,7);}
});
test('Service-worker install, scoped fetch, offline fallback, and cache isolation (mocked CacheStorage)',async()=>{
  const base='https://example.test/qinterval/';const handlers={};const cacheMap=new Map();let online=true,claimed=false;
  class MemoryCache{constructor(){this.entries=new Map();}async addAll(requests){for(const req of requests){const local=req.url.slice(base.length);assert(fs.existsSync(path.join(root,local)),local);this.entries.set(req.url,new Response(fs.readFileSync(path.join(root,local))));}}async put(key,resp){this.entries.set(key,resp);}async match(key){return this.entries.get(key)?.clone();}}
  const caches={async open(k){if(!cacheMap.has(k))cacheMap.set(k,new MemoryCache());return cacheMap.get(k);},async keys(){return [...cacheMap.keys()];},async delete(k){return cacheMap.delete(k);}};
  await caches.open('other-miniapp');await caches.open('qinterval-shell-old');
  const self={registration:{scope:base},addEventListener:(name,fn)=>handlers[name]=fn,async skipWaiting(){},clients:{async claim(){claimed=true;}}};
  vm.runInNewContext(read('sw.js'),{self,caches,URL,Request,Response,fetch:async()=>{if(!online)throw Error('offline');return new Response('fresh');}});
  const event=async name=>{let pending;handlers[name]({waitUntil:value=>pending=value});await pending;};
  await event('install');await event('activate');assert(claimed);assert.deepEqual(await caches.keys(),['other-miniapp','qinterval-shell-v0.1.0']);
  const dispatch=(url,mode='navigate',method='GET')=>{let result;handlers.fetch({request:{url,mode,method},respondWith:p=>result=p});return result;};
  assert.equal(dispatch('https://example.test/other/'),undefined);assert.equal(dispatch('https://another.test/qinterval/'),undefined);assert.equal(dispatch(base,'navigate','POST'),undefined);
  online=false;assert.match(await (await dispatch(base)).text(),/<title>QInterval<\/title>/);
  assert.match(await (await dispatch(base+'core.js','cors')).text(),/Civil-date arithmetic/);
  online=true;assert.equal(await (await dispatch(base)).text(),'fresh');online=false;assert.equal(await (await dispatch(base)).text(),'fresh');
});
