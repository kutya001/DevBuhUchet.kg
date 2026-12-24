// Проверка обучения перед выпуском версии (правило заказчика 24.12.2026: инструкции обновляются вместе с функцией).
// Открывает dist/prototype.html в браузере на ПК и телефоне и останавливает сборку, если:
//   - «Показать как» пустой: шаг должен показать что-то на экране, а не нашлось ни одного места;
//   - у вкладки модуля нет подсказки в refDB.kbUi.tabs.
// Запуск: node check_shows.js [id шага …] — без списка проверяются все. Вызывается из check.py; нужен Playwright с Chromium.
const fs=require('fs'),path=require('path'),{chromium}=require('playwright');
const FILE=path.join(__dirname,'dist/prototype.html'),ONLY=process.argv.slice(2);
const SIZES={'ПК':{viewport:{width:1440,height:900}},'телефон':{viewport:{width:390,height:844},isMobile:true,hasTouch:true}};
const ref=JSON.parse(fs.readFileSync(path.join(__dirname,'data/refDB.json'),'utf8'));

// Один проход: пользователь (владелец или администратор) на одном размере экрана
async function pass(browser,size,who){
  const page=await(await browser.newContext(SIZES[size])).newPage(),out=[];
  page.on('pageerror',e=>out.push(`Ошибка на странице (${size}): ${e.message}`));
  await page.goto('file://'+FILE);await page.waitForFunction(()=>typeof KBS!=='undefined'&&KBS.length&&typeof tExpand==='function'&&!!document.querySelector('#mbody'));
  await page.waitForTimeout(1500);
  const stale=await page.evaluate(([a,b])=>JSON.stringify(DBSRC.ref.db.kbShows)!==a||JSON.stringify(DBSRC.ref.db.kbUi)!==b,[JSON.stringify(ref.kbShows),JSON.stringify(ref.kbUi)]);
  if(stale){await page.close();return ['dist/prototype.html собран не из текущего refDB.json — сначала python3 build.py']}
  if(who==='admin')await page.evaluate(()=>{S.me='admin';derive();go(mods()[0].id)});
  const found=await page.evaluate(async([only,adm])=>{const res=[];
    if(!only.length)for(const m of mods())for(const t of modTabs(m))if(!String((KBUI.tabs||{})[m.id+'.'+t.id]||'').trim())res.push(`Вкладка «${t.label}» модуля «${m.title}» (${m.id}.${t.id}): нет подсказки в refDB.kbUi.tabs`);
    for(const i of KBS.filter(x=>x.active!==false&&!!(KBG.find(g=>g.id===x.g)||{}).adm===adm&&(!only.length||only.includes(x.id)))){
      try{const scr=tScrOfStep(i);let aim=0,ok=0;
        for(const it of tItemsForStep(i).slice(1,-1)){if(!(it.s||it.m||it.txt||it.auto||it.gen))continue;aim++;ok+=(await tExpand([it],scr)).length}
        if(aim&&!ok)res.push(`Урок «${i.t}» (${i.id}): «Показать как» пустой`)}
      catch(e){res.push(`Урок «${i.t}» (${i.id}): показ падает — ${e.message}`)}
      MODALS.slice().forEach(m=>m.close());closePop()}
    return res},[ONLY,who==='admin']);
  await page.close();return out.concat(found.map(x=>x.startsWith('Вкладка')?x:`${x} — ${size}`))}

(async()=>{const browser=await chromium.launch();
  const all=(await Promise.all(Object.keys(SIZES).flatMap(s=>['owner','admin'].map(w=>pass(browser,s,w))))).flat();
  await browser.close();const errs=[...new Set(all)];errs.forEach(e=>console.log(e));process.exit(errs.length?1:0)})()
  .catch(e=>{console.log('Проверка обучения не запустилась: '+String(e.message||e).split('\n')[0]);process.exit(1)});
