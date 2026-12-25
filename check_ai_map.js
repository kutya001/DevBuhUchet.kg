// Проверка карты экранов для ИИ (доработки 25.12.2026, П10): помощь по платформе не должна вести на экран или статью, которых нет.
// Открывает dist/prototype.html, проходит каждую ссылку aiMap() и ссылки ответов администратора. Запуск: node check_ai_map.js; вызывается из check.py.
const path=require('path'),{chromium}=require('playwright');
(async()=>{const b=await chromium.launch(),p=await b.newPage(),out=[];p.on('pageerror',e=>out.push('Ошибка на странице: '+e.message));
  await p.goto('file://'+path.join(__dirname,'dist/prototype.html'));await p.waitForFunction(()=>typeof aiMap==='function'&&!!document.querySelector('#mbody'));await p.waitForTimeout(800);
  out.push(...await p.evaluate(async()=>{const bad=[],W=ms=>new Promise(r=>setTimeout(r,ms)),seen=new Set(),F=['profile','ai','ailog','reqs'];S.me='e1';derive();
    const see=async(who,go,name)=>{const k=who+go.join('.');if(seen.has(k))return;seen.add(k);const m=mods().find(x=>x.id===go[0]);if(!m)return bad.push(`Карта экранов ИИ: «${name}» ведёт в модуль «${go[0]}», его нет`);
      if(go[1]&&!modTabs(m).some(t=>t.id===go[1]))return bad.push(`Карта экранов ИИ: «${name}» ведёт на вкладку «${go.join('.')}», её нет`);
      go_(go[0],go[1]);await W(25);if(S.mod!==go[0]||go[1]&&S.tab!==go[1])bad.push(`Карта экранов ИИ: «${name}» — вместо «${go.join('.')}» открылся «${S.mod}.${S.tab}»`)},go_=(a,c)=>window.eval(`go(${JSON.stringify(a)},${JSON.stringify(c||null)})`);
    for(const x of aiMap()){await see('b',x.go,x.p);if(x.art&&!KB_ARTS.some(a=>a.id===x.art&&a.active!==false))bad.push(`Карта экранов ИИ: «${x.p}» — нет статьи «${x.art}»`);if(x.f&&!F.includes(x.f))bad.push(`Карта экранов ИИ: «${x.p}» — неизвестное окно «${x.f}»`);if(x.perm&&!PERMS.some(q=>q[0]===x.perm))bad.push(`Карта экранов ИИ: «${x.p}» — нет права «${x.perm}»`)}
    const nav=async(T,who)=>{for(const k in T){let r;try{r=T[k].run({text:'долг',name:'а'})}catch(e){bad.push(`Функция ИИ «${T[k].q}»: ${e.message}`);continue}for(const l of r.links||[])if(l.o.k==='nav')await see(who,[l.o.mod,l.o.tab].filter(Boolean),T[k].q)}};
    await nav(aiTools,'b');S.me='admin';derive();await nav(AIA_TOOLS,'a');return bad}));
  await b.close();[...new Set(out)].forEach(x=>console.log(x));process.exit(out.length?1:0)})().catch(e=>{console.log('Проверка карты экранов ИИ не запустилась: '+String(e.message||e).split('\n')[0]);process.exit(1)});
