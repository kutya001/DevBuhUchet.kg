'use strict';
// Сайт организации (доработки 20.12.2026, ТЗ ed359 «Доработки 20.12.2026: сайт организации с конструктором и обращения через сайт», П1–П10).
// Здесь — устройство сайта: блоки и их поля, шаблоны, кнопки связи, проверка ссылок, сборка страницы из блоков (одна для редактора, просмотра и посетителя).
// Редактор — site-editor.js, сайт глазами посетителя — site-public.js, обращения — site-appeals.js, Админка — admin/site-admin.js.
/* ═════════════ Блоки страницы ═════════════ */
// [ключ, название, значок, что в блоке]; «Шапка» всегда первая, «Подвал» — последний: их не двигают, не копируют и не удаляют (по умолчанию)
const SITE_BLOCKS=[['head','Шапка','menu','Логотип, название, меню и кнопки связи'],['hero','Первый экран','star','Заголовок, текст, фото и кнопка'],['about','О компании','building','Заголовок, текст и фото'],
 ['adv','Преимущества','check','Список: что вы делаете лучше других'],['reviews','Отзывы','chat','Отзывы клиентов'],['faq','Вопросы и ответы','help','Частые вопросы'],['services','Услуги','briefcase','Карточки: название, описание, цена'],
 ['prices','Цены','coins','Строки «услуга — цена»'],['team','Команда','users','Имя, должность, фото: вписываете сами'],['gallery','Фотогалерея','image','Фото с полки «Фото сайта»'],['video','Видео','film','Ролики YouTube по ссылке, до 6'],
 ['map','Карта','pin','Адрес, точка на карте, 2ГИС'],['contacts','Контакты','phone','Адрес, часы работы, кнопки связи'],['write','Написать нам','send','Заявка и вопрос от посетителя'],['cab','Кабинет клиента','key','Вход клиента на свою страницу по ИНН'],['foot','Подвал','layers','Кнопки связи значками и строка платформы']];
const SITE_BL=Object.fromEntries(SITE_BLOCKS.map(b=>[b[0],b]));
const SITE_FIXED=['head','foot'];
// Пределы (по умолчанию): фото на сайт, загрузок в час, кнопок связи, роликов в блоке, знаков в тексте блока и в обращении
const SITE_PH_MAX=60,SITE_UP_HOUR=30,SITE_BTN_MAX=12,SITE_VID_MAX=6,SITE_TXT_MAX=2000,SITE_ITEMS_MAX=20,SITE_MSG_MAX=1000,SITE_VERS=10;
const SITE_ACCENTS=['#2563eb','#0f766e','#16a34a','#ea580c','#dc2626','#9333ea','#0e7490','#1f2937'];
const SITE_FONTS=[['inter','Современный'],['serif','Классический'],['strict','Строгий'],['soft','Мягкий']];
const SITE_RADII=[['0','Без скругления'],['m','Среднее'],['l','Крупное']];
const SITE_SHAPES=[['wide','Широкое'],['square','Квадрат'],['portrait','Портрет']];
// Шаблоны ведёт администратор платформы (Админка → «Организации» → «Сайты организаций» → «Шаблоны»), они лежат в справочниках платформы
const SITE_TPLS=DB.ref.siteTemplates;
const siteTpl=id=>SITE_TPLS.find(t=>t.id===id)||SITE_TPLS[0];

/* ═════════════ Кнопки связи (П3, дополнение 20.12.2026) ═════════════ */
// Вид: подпись, значок, что вводит организация (phone — номер, tg — имя или ссылка t.me, mail — адрес, url — ссылка https своего сайта), допустимые сайты
const SITE_BTN={call:{l:'Позвонить',ic:'phone',t:'phone'},wa:{l:'WhatsApp',ic:'chat',t:'phone'},tg:{l:'Telegram',ic:'tg',t:'tg'},mail:{l:'Почта',ic:'mail',t:'mail'},
 gis:{l:'2ГИС',ic:'pin',t:'url',host:/(^|\.)2gis\.(kg|ru|com|kz)$/,err:'Это не ссылка на 2ГИС',ph:'https://2gis.kg/bishkek/firm/…'},
 ig:{l:'Instagram',ic:'image',t:'url',host:/(^|\.)instagram\.com$/,err:'Это не ссылка на Instagram',ph:'https://instagram.com/…'},
 fb:{l:'Facebook',ic:'users',t:'url',host:/(^|\.)(facebook\.com|fb\.com)$/,err:'Это не ссылка на Facebook',ph:'https://facebook.com/…'},
 tt:{l:'TikTok',ic:'film',t:'url',host:/(^|\.)tiktok\.com$/,err:'Это не ссылка на TikTok',ph:'https://tiktok.com/@…'},
 yt:{l:'YouTube',ic:'play',t:'url',host:/(^|\.)(youtube\.com|youtu\.be)$/,err:'Это не ссылка на YouTube',ph:'https://youtube.com/@…'},
 web:{l:'Сайт',ic:'globe',t:'url',host:null,err:'Это не ссылка на сайт',ph:'https://…'}};
// Ссылка только https и только на сайт своего вида: «javascript:», «data:», чужой сайт и адрес с логином не принимаются
function siteUrlErr(k,v){const b=SITE_BTN[k],s=String(v||'').trim();if(!s)return 'Вставьте ссылку';let u;try{u=new URL(s)}catch(e){return b.err}
  if(u.protocol!=='https:')return 'Ссылка должна начинаться с https://';if(u.username||u.password||u.port)return b.err;const h=u.hostname.toLowerCase();if(!/^[a-z0-9.-]+\.[a-z]{2,}$/.test(h))return b.err;
  if(b.host&&!b.host.test(h))return b.err;return ''}
const SITE_TG_RE=/^@?([A-Za-z][A-Za-z0-9_]{4,31})$/;
const siteTgName=v=>{const s=String(v||'').trim();let m=s.match(SITE_TG_RE);if(m)return m[1];try{const u=new URL(s);if(u.protocol==='https:'&&/^(t\.me|telegram\.me)$/.test(u.hostname)){m=u.pathname.replace(/^\/+|\/+$/g,'').match(SITE_TG_RE);if(m)return m[1]}}catch(e){}return ''};
const SITE_MAIL_RE=/^[A-Za-z0-9._%+-]{1,64}@[A-Za-z0-9-]+(\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}$/;
// Значение кнопки: из «Основного» (телефон, почта) или своё
const siteBtnVal=b=>b.org?(b.k==='mail'?ORG.email||'':ORG.phone||null):b.v;
// Ошибка значения кнопки; пусто — кнопка не показывается на сайте, но ошибкой не считается только у подставленных из «Основного»
function siteBtnErr(b){const d=SITE_BTN[b.k],v=siteBtnVal(b);if(!d)return 'Неизвестный вид кнопки';
  if(d.t==='phone'){if(b.org)return '';const p=v&&v.digits?v:null;return p&&phoneOk(p)?'':'Номер — 9 цифр после кода страны'}
  if(d.t==='tg')return siteTgName(v)?'':'Это не ссылка на Telegram: имя вида @firma или ссылка https://t.me/firma';
  if(d.t==='mail'){if(b.org)return '';return SITE_MAIL_RE.test(String(v||'').trim())?'':'Проверьте адрес почты'}
  if(b.k==='gis'&&!String(v||'').trim())return '';
  return siteUrlErr(b.k,v)}
const phoneOk=p=>{const d=PH[p.cc]||PH.KG;return !!p&&!!p.digits&&p.digits.length===String(d.code).length+d.mask.split('X').length-1};
// Адрес перехода собирает платформа: tel:, wa.me с готовым началом, t.me, mailto:, 2ГИС из блока «Карта», ссылка https
function siteBtnHref(b,snap){const d=SITE_BTN[b.k],v=siteBtnVal(b);if(!d)return '';
  if(d.t==='phone'){if(!v||!v.digits||!phoneOk(v))return '';return b.k==='call'?'tel:+'+v.digits:waLink(v,TPL.waSiteBtn||'Здравствуйте! Пишу с вашего сайта.')}
  if(d.t==='tg'){const n=siteTgName(v);return n?'https://t.me/'+n:''}
  if(d.t==='mail'){const s=String(v||'').trim();return SITE_MAIL_RE.test(s)?'mailto:'+s:''}
  if(b.k==='gis'&&!String(v||'').trim()){const m=snap&&siteMapBlock(snap);return m?siteGisUrl(m):''}
  return siteUrlErr(b.k,v)?'':String(v).trim()}
const siteBtnCap=b=>b.cap||SITE_BTN[b.k].l;
const siteBtnShown=(b,snap)=>!b.off&&!!siteBtnHref(b,snap);

/* ═════════════ Видео (П3, блок «Видео») ═════════════ */
// Из ссылки берётся только номер ролика: обычная, короткая youtu.be, Shorts, встраивание и live; код вставки и чужие сайты не принимаются
function siteYt(s){s=String(s||'').trim();let u;try{u=new URL(s)}catch(e){return ''}if(u.protocol!=='https:'&&u.protocol!=='http:')return '';
  const h=u.hostname.toLowerCase().replace(/^(www\.|m\.|music\.)/,''),ok=x=>/^[A-Za-z0-9_-]{11}$/.test(x)?x:'';
  if(h==='youtu.be')return ok(u.pathname.slice(1).split('/')[0]);
  if(h!=='youtube.com'&&h!=='youtube-nocookie.com')return '';
  if(u.pathname==='/watch')return ok(u.searchParams.get('v')||'');
  const m=u.pathname.match(/^\/(shorts|embed|live|v)\/([^/?#]+)/);return m?ok(m[2]):''}
const siteYtEmbed=id=>`https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0`;

/* ═════════════ Карта (П3, блок «Карта») ═════════════ */
// Точка на карте — широта и долгота; вместо точки — ссылка на карточку в 2ГИС. В прототипе карта для выбора точки — схема Бишкека
const SITE_BBOX={s:42.80,n:42.92,w:74.50,e:74.70};
const siteMapBlock=snap=>(snap.blocks||[]).find(b=>b.k==='map'&&!b.hide&&(b.pt||b.gis||siteMapAddr(b)));
const siteMapAddr=b=>(b.own?b.addr:ORG.address)||'';
function siteGisUrl(b){if(b.gis&&!siteUrlErr('gis',b.gis))return b.gis;if(b.pt)return `https://2gis.kg/bishkek/geo/${b.pt.lng.toFixed(6)},${b.pt.lat.toFixed(6)}`;const a=siteMapAddr(b);return a?'https://2gis.kg/bishkek/search/'+encodeURIComponent(a):''}
const siteRouteUrl=b=>b.pt?`https://2gis.kg/bishkek/directions/points/%7C${b.pt.lng.toFixed(6)}%2C${b.pt.lat.toFixed(6)}`:siteGisUrl(b);
// Карта внутри страницы — только после «Показать карту»; в прототипе OpenStreetMap (2ГИС-виджет требует чужой скрипт, его страница не подключает)
const siteOsm=pt=>{const d=.006;return `https://www.openstreetmap.org/export/embed.html?bbox=${(pt.lng-d).toFixed(5)}%2C${(pt.lat-d/2).toFixed(5)}%2C${(pt.lng+d).toFixed(5)}%2C${(pt.lat+d/2).toFixed(5)}&layer=mapnik&marker=${pt.lat.toFixed(5)}%2C${pt.lng.toFixed(5)}`};

/* ═════════════ Сайт организации: данные ═════════════ */
// ORG.site: tpl — шаблон, draft — черновик {theme, blocks, btns, seo}, pub — опубликованная копия (то же + at, by), vers — последние 10 опубликованных,
// searchOn — «Показывать в поиске», off — снят с публикации {why, at, by}, review — отправлен на проверку, rulesOk — согласие с «Правилами размещения»,
// recips — «Кому приходят обращения» (null — владельцы), views — просмотры по дням, photos — полка «Фото сайта», lock — кто сейчас правит,
// spam — телефоны с итогом «Спам», oldSlugs — прежние адреса на 90 дней, wrOff — администратор выключил «Написать нам»
const siteOn=()=>feat('site');
let SITE_BID=0;
const siteNewId=p=>p+Date.now().toString(36)+(++SITE_BID);
function siteBlockNew(k){const b={id:siteNewId('b'),k,hide:false},nm=ORG.name||'Наша фирма';
  const put={head:{menu:true},
    hero:{title:nm,text:'Ведём учёт и сдаём отчёты за вас: налоги, Соцфонд и статистика — вовремя и без штрафов.',photo:null,btn:'write',btnText:'Оставить заявку'},
    about:{title:'О компании',text:`${nm} — бухгалтерская фирма. Ведём учёт ОсОО и ИП, сдаём отчёты в налоговую, Соцфонд и Нацстатком.${ORG.head?' Руководитель — '+ORG.head+'.':''}`,photo:null},
    adv:{title:'Почему мы',items:[{t:'Сдаём вовремя',d:'Следим за сроками каждого отчёта'},{t:'Без штрафов',d:'Проверяем суммы до отправки'},{t:'Всё онлайн',d:'Отчёты, файлы и оплаты на вашей странице'}]},
    reviews:{title:'Отзывы клиентов',items:[{name:'Имя клиента',text:'Здесь будет отзыв вашего клиента.'}]},
    faq:{title:'Вопросы и ответы',items:[{q:'Сколько стоит обслуживание?',a:'Зависит от налогового режима и числа сотрудников. Оставьте заявку — посчитаем.'},{q:'Можно перейти к вам в середине года?',a:'Да. Примем дела и проверим прошлые отчёты.'}]},
    services:{title:'Услуги',items:[{name:'Бухгалтерское обслуживание',desc:'Учёт, отчёты в налоговую, Соцфонд и Нацстатком',price:''},{name:'Регистрация ОсОО и ИП',desc:'Документы и постановка на учёт',price:''},{name:'Восстановление учёта',desc:'Наведём порядок в прошлых периодах',price:''}]},
    prices:{title:'Цены',items:[{name:'ИП на едином налоге',price:'от 2 000 сом в месяц'},{name:'ОсОО на общем режиме',price:'от 8 000 сом в месяц'}],note:'Точная цена — после разговора'},
    team:{title:'Команда',items:[{name:ORG.head||'Имя и фамилия',role:'Руководитель',photo:null}]},
    gallery:{title:'Фотогалерея',photos:[]},video:{title:'Видео',items:[]},map:{title:'Как нас найти',own:false,addr:'',pt:null,gis:''},
    contacts:{title:'Контакты',hours:'Пн–Пт, 9:00–18:00',iconsOnly:false},write:{title:'Написать нам',text:'Оставьте заявку или задайте вопрос — ответим в рабочее время.',lead:true,q:true},
    cab:{title:'Кабинет клиента',text:'Вы уже наш клиент? Откройте свою страницу: отчёты, оплаты и файлы.'},foot:{icons:true,text:''}}[k]||{};
  return Object.assign(b,structuredClone(put))}
// В «Контактах» любого шаблона сразу стоят «Позвонить» и «Почта» из «Основного» (дополнение 20.12.2026)
const siteBtnsNew=()=>[{id:siteNewId('k'),k:'call',org:true,v:null,cap:'',head:true},{id:siteNewId('k'),k:'mail',org:true,v:'',cap:'',head:false}];
function siteSnapNew(tplId){const t=siteTpl(tplId);return {tpl:t.id,theme:Object.assign({},t.theme),blocks:t.blocks.map(siteBlockNew),btns:siteBtnsNew(),seo:{title:'',desc:'',img:null}}}
// Черновик по шаблону «Стандартный» появляется вместе с функцией; посетителям не виден до «Опубликовать» (П5)
function siteInit(){if(ORG.site)return ORG.site;ORG.site={draft:siteSnapNew('std'),pub:null,vers:[],searchOn:true,off:null,review:null,rulesOk:false,recips:null,views:{},photos:[],lock:null,spam:[],wrOff:false,upl:[],seen:false};dbSoon();return ORG.site}
// Смена шаблона (П5): состав, порядок, цвета и шрифт — из шаблона; тексты и фото остаются в блоках с тем же названием; блоков, которых в шаблоне нет, не удаляем — скрываем
function siteApplyTpl(snap,tplId){const t=siteTpl(tplId),old=snap.blocks.slice(),used=new Set(),out=[];
  t.blocks.forEach(k=>{const b=old.find(x=>x.k===k&&!used.has(x.id));if(b){used.add(b.id);b.hide=false;out.push(b)}else out.push(siteBlockNew(k))});
  const foot=out.find(b=>b.k==='foot');const rest=old.filter(b=>!used.has(b.id)).map(b=>Object.assign(b,{hide:true}));
  snap.blocks=foot?[...out.filter(b=>b!==foot),...rest,foot]:[...out,...rest];snap.tpl=t.id;snap.theme=Object.assign({},t.theme);return snap}
const siteSnapClone=s=>JSON.parse(JSON.stringify(s));
const siteSame=(a,b)=>!!a&&!!b&&JSON.stringify({...a,at:0,by:0})===JSON.stringify({...b,at:0,by:0});

/* ═════════════ Видно ли сайт посетителю (П2, П7) ═════════════ */
// Не опубликован, снят, организация заблокирована, подписка не оплачена больше 30 дней — «Страница не найдена» (одинаково для всех случаев);
// в первые 30 дней после «Оплачено до» сайт виден без «Написать нам» и «Кабинета клиента»
function siteState(){const s=ORG.site;if(!siteOn()||!s||!s.pub)return {vis:false,why:'nopub'};if(s.off)return {vis:false,why:'off'};
  const po=(DB.platformOrgs||[]).find(o=>o.self||o.id===ORG.id);if(po&&po.active===false)return {vis:false,why:'blocked'};
  if(typeof subClosed==='function'&&subClosed(ORG.id)){const sb=typeof subOf==='function'?subOf(ORG.id):null,to=sb&&sb.paidTo?sb.paidTo.slice(0,10):null,d=to?Math.round((Date.parse(TODAY)-Date.parse(to))/864e5):999;
    if(d>30)return {vis:false,why:'sub'};return {vis:true,noForms:true,why:'sub30',till:to?addDays(to,30):null}}
  return {vis:true,noForms:false}}
const siteStateT={nopub:'Не опубликован',off:'Снят с публикации',blocked:'Скрыт: организация заблокирована',sub:'Скрыт: подписка не оплачена',sub30:'Виден 30 дней после окончания подписки'};
const siteUrl=()=>'www.buhuchet.kg/'+ORG.slug;
// Смена адреса (П1): прежний адрес 90 дней ведёт на сайт по новому и не отдаётся другой организации; ссылки контрагентов по старому адресу не открываются, как раньше
function siteSlugSet(sg,who){const o=ORG.slug;if(!o||o===sg)return;ORG.slug=sg;ORG.oldSlugs=(ORG.oldSlugs||[]).filter(x=>x.slug!==sg&&x.till>=TODAY);ORG.oldSlugs.push({slug:o,till:addDays(TODAY,90)});
  log('org','main',`Адрес сайта и страниц контрагентов: ${o} → ${sg}`,null,who?{who}:undefined);if(ORG.site&&ORG.site.pub)log('org','site',`Смена адреса сайта: ${o} → ${sg}; старый адрес ведёт на новый до ${fmtD(addDays(TODAY,90))}`,null,who?{who}:undefined)}
const siteViews30=s=>{s=s||ORG.site;if(!s)return 0;let n=0;for(let i=0;i<30;i++)n+=+(s.views||{})[addDays(TODAY,-i)]||0;return n};

/* ═════════════ Сборка страницы из блоков ═════════════ */
// mode: 'pub' — посетитель, 'edit' — редактор (тексты правятся прямо на странице), 'prev' — просмотр шаблона. Всё, что ввела организация, выводится как текст:
// своего кода и вставок нет; ролик и карта собираются платформой и грузятся только после нажатия посетителя
const stPhoto=id=>id&&ORG.site?(ORG.site.photos||[]).find(p=>p.id===id):null;
function stPh(id,shape,cls=''){const p=stPhoto(id);if(!p)return '';const sh=shape||p.shape||'wide';
  return p.src?`<div class="st-img st-${sh} ${cls}"><img src="${p.src}" alt="${esc(p.alt||'')}" loading="lazy"></div>`:`<div class="st-img st-${sh} st-ph ${cls}" style="--h:${+p.hue||210}" role="img" aria-label="${esc(p.alt||p.name||'Фото')}">${ic('image')}${p.heic?'<span>HEIC</span>':''}</div>`}
function stT(o,b,path,tag,cls,ph){const v=stGet(b,path);const t=String(v==null?'':v);
  if(o.mode==='edit')return `<${tag} class="${cls}" contenteditable="true" spellcheck="true" data-se="${b.id}" data-sp="${path}" data-ph="${esc(ph||'')}">${esc(t)}</${tag}>`;
  return t?`<${tag} class="${cls}">${esc(t)}</${tag}>`:''}
const stGet=(b,path)=>path.split('.').reduce((a,k)=>a==null?a:a[k],b);
function stSet(b,path,v){const p=path.split('.');let o=b;for(let i=0;i<p.length-1;i++){o=o[p[i]];if(o==null)return}o[p[p.length-1]]=v}
const stMenu=snap=>snap.blocks.filter(b=>!b.hide&&!['head','hero','foot'].includes(b.k)&&b.title).slice(0,6);
function stBtn(b,snap,o,cls=''){const h=siteBtnHref(b,snap);if(!h||b.off)return '';const d=SITE_BTN[b.k],only=cls.includes('st-ico'),ext=/^https:/.test(h);
  // «Позвонить» на компьютере — номер и «Скопировать» (по нажатию), на телефоне — набор номера
  if(b.k==='call'&&o.mode==='pub')return `<button type="button" class="st-cb ${cls}" data-st-call="${esc(b.id)}" title="${esc(siteBtnCap(b))}">${ic(d.ic)}${only?'':`<span>${esc(siteBtnCap(b))}</span>`}</button>`;
  return `<a class="st-cb ${cls}" href="${o.mode==='pub'?esc(h):'#'}"${o.mode==='pub'&&ext?' target="_blank" rel="noopener noreferrer"':''} data-st-a title="${esc(siteBtnCap(b))}">${ic(d.ic)}${only?'':`<span>${esc(siteBtnCap(b))}</span>`}</a>`}
function stItems(o,b,arr,fn,addLbl){const l=(b.items||[]).map((x,i)=>fn(x,i)).join('');return l+(o.mode==='edit'&&addLbl?`<button type="button" class="st-add" data-st-add="${b.id}">${ic('plus','sm')}${addLbl}</button>`:'')}
function stBlock(b,snap,o){const k=b.k,st=o.state||{},T_=(p,tag,cls,ph)=>stT(o,b,p,tag,cls,ph),noPh=snap.theme&&snap.theme.style==='strict'||siteTpl(snap.tpl).style==='strict';
  const ttl=T_('title','h2','st-h2','Заголовок блока');
  const btns=snap.btns.filter(x=>siteBtnShown(x,snap));
  switch(k){
  case 'head':{const nm=ORG.name||'',logo=ORG.logo?`<img src="${ORG.logo}" alt="" class="st-logo">`:`<span class="st-logo">${esc(initials(nm.replace(/^(ОсОО|ИП|ОАО|ЗАО)\s+/,'').replace(/[«»"]/g,'')))}</span>`;
    const menu=b.menu!==false?stMenu(snap).map(x=>`<a href="#" data-st-go="${x.id}">${esc(x.title)}</a>`).join(''):'';const hb=btns.filter(x=>x.head).slice(0,2);
    return `<div class="st-brand">${logo}<b>${esc(nm)}</b></div>${menu?`<nav class="st-menu">${menu}</nav>`:''}<span class="st-grow"></span><div class="st-hb">${hb.map(x=>stBtn(x,snap,o,'st-ico')).join('')}</div>`}
  case 'hero':{const ph=noPh?'':stPh(b.photo,'wide','st-hero-img');const bt=b.btn==='none'?'':b.btn==='call'?(btns.find(x=>x.k==='call'||x.k==='wa')?stBtn(btns.find(x=>x.k==='call'||x.k==='wa'),snap,o,'st-cta'):''):`<a href="#" class="st-cb st-cta" data-st-write>${esc(b.btnText||'Оставить заявку')}</a>`;
    return `<div class="st-hero-in"><div class="st-hero-t">${T_('title','h1','st-h1','Заголовок')}${T_('text','p','st-lead','Текст под заголовком')}${bt?`<div class="st-row">${bt}</div>`:''}</div>${ph}</div>`}
  case 'about':return `<div class="st-two${b.photo&&!noPh?'':' st-one'}"><div>${ttl}${T_('text','p','st-p','Расскажите о фирме')}</div>${noPh?'':stPh(b.photo,'',``)}</div>`;
  case 'adv':return `${ttl}<div class="st-grid3">${stItems(o,b,b.items,(x,i)=>`<div class="st-card">${ic('check')}${T_(`items.${i}.t`,'b','st-ct','Преимущество')}${T_(`items.${i}.d`,'p','st-p','Пояснение')}</div>`,'Добавить')}</div>`;
  case 'reviews':return `${ttl}<div class="st-grid3">${stItems(o,b,b.items,(x,i)=>`<figure class="st-card st-rev">${T_(`items.${i}.text`,'blockquote','st-p','Текст отзыва')}${T_(`items.${i}.name`,'figcaption','st-muted','Имя клиента')}</figure>`,'Добавить отзыв')}</div>`;
  case 'faq':return `${ttl}<div class="st-faq">${stItems(o,b,b.items,(x,i)=>o.mode==='edit'?`<div class="st-q">${T_(`items.${i}.q`,'b','st-ct','Вопрос')}${T_(`items.${i}.a`,'p','st-p','Ответ')}</div>`:`<details class="st-q"><summary>${esc(x.q||'')}</summary><p class="st-p">${esc(x.a||'')}</p></details>`,'Добавить вопрос')}</div>`;
  case 'services':return `${ttl}<div class="st-grid3">${stItems(o,b,b.items,(x,i)=>`<div class="st-card">${T_(`items.${i}.name`,'b','st-ct','Услуга')}${T_(`items.${i}.desc`,'p','st-p','Описание')}${x.price||o.mode==='edit'?T_(`items.${i}.price`,'span','st-price','Цена — по желанию'):''}</div>`,'Добавить услугу')}</div>`;
  case 'prices':return `${ttl}<div class="st-prices">${stItems(o,b,b.items,(x,i)=>`<div class="st-pr">${T_(`items.${i}.name`,'span','','Услуга')}<i></i>${T_(`items.${i}.price`,'b','','Цена')}</div>`,'Добавить строку')}</div>${T_('note','p','st-muted','Примечание')}`;
  case 'team':return `${ttl}<div class="st-grid3 st-team">${stItems(o,b,b.items,(x,i)=>`<div class="st-card st-mem">${noPh?'':x.photo?stPh(x.photo,'square','st-ava'):`<span class="st-ava st-ava0">${esc(initials(x.name||'?'))}</span>`}${T_(`items.${i}.name`,'b','st-ct','Имя и фамилия')}${T_(`items.${i}.role`,'span','st-muted','Должность')}</div>`,'Добавить человека')}</div>`;
  case 'gallery':{const ps=(b.photos||[]).filter(stPhoto);return `${ttl}${ps.length?`<div class="st-gal">${ps.map(id=>stPh(id,'square')).join('')}</div>`:o.mode==='edit'?`<p class="st-muted">Добавьте фото в настройках блока справа</p>`:''}`}
  case 'video':{const vs=(b.items||[]).filter(x=>siteYt(x.url));const one=vs.length===1;
    return `${ttl}${vs.length?`<div class="st-vids${one?' one':''}">${vs.map(x=>{const id=siteYt(x.url),pl=st.play&&st.play[b.id+'|'+id];
      return `<figure class="st-vid">${pl?`<div class="st-vf"><iframe src="${siteYtEmbed(id)}" title="${esc(x.cap||'Видео YouTube')}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen referrerpolicy="strict-origin-when-cross-origin"></iframe></div>`
        :`<button type="button" class="st-vf st-vcov" data-st-play="${b.id}|${id}" aria-label="Смотреть: ${esc(x.cap||'видео')}"><span class="st-vplay">▶</span><span class="st-vcap">${esc(x.cap||'Видео YouTube')}</span></button>`}${x.cap&&pl?`<figcaption class="st-muted">${esc(x.cap)}</figcaption>`:''}</figure>`}).join('')}</div>`:o.mode==='edit'?`<p class="st-muted">Вставьте ссылку на ролик YouTube в настройках блока справа</p>`:''}`}
  case 'map':{const a=siteMapAddr(b),shown=st.map&&st.map[b.id]&&b.pt;
    const gis=siteGisUrl(b),pub=o.mode==='pub',href=u=>pub?esc(u):'#',tgt=pub?' target="_blank" rel="noopener noreferrer"':'';
    return `${ttl}<p class="st-addr">${ic('pin')}<span>${esc(a||'Адрес не указан')}</span></p><div class="st-row">${gis?`<a class="st-cb" href="${href(gis)}"${tgt} data-st-a>${ic('pin')}<span>Открыть в 2ГИС</span></a>`:''}${b.pt||b.gis?`<a class="st-cb" href="${href(siteRouteUrl(b))}"${tgt} data-st-a>${ic('right')}<span>Маршрут</span></a>`:''}${a?`<button type="button" class="st-cb" data-st-copy="${esc(a)}">${ic('copy')}<span>Скопировать адрес</span></button>`:''}${b.pt?`<button type="button" class="st-cb" data-st-map="${b.id}">${ic('eye')}<span>Показать карту</span></button>`:''}</div>
      ${shown?`<div class="st-mapf"><iframe src="${siteOsm(b.pt)}" title="Карта: ${esc(a)}" loading="lazy" referrerpolicy="no-referrer"></iframe></div>`:''}`}
  case 'contacts':{const a=siteMapAddr(snap.blocks.find(x=>x.k==='map')||{own:false}),m=snap.blocks.find(x=>x.k==='map'&&!x.hide),gis=a?siteGisUrl(m||{own:false}):'';
    return `${ttl}<div class="st-cont">${a?`<a class="st-addr st-addr-a" href="${o.mode==='pub'&&gis?esc(gis):'#'}"${o.mode==='pub'?' target="_blank" rel="noopener noreferrer"':''} data-st-a>${ic('pin')}<span>${esc(a)}</span></a>`:''}${T_('hours','p','st-muted','Часы работы')}
      <div class="st-row st-btns${b.iconsOnly?' st-only':''}">${btns.map(x=>stBtn(x,snap,o,b.iconsOnly?'st-ico':'')).join('')||(o.mode==='edit'?'<span class="st-muted">Добавьте кнопки связи в настройках справа</span>':'')}</div></div>`}
  case 'write':{const off=o.noForms||(ORG.site&&ORG.site.wrOff);if(off&&o.mode==='pub')return '';
    return `${ttl}${T_('text','p','st-p','Пояснение')}<div class="st-row">${b.lead!==false?`<button type="button" class="st-cb st-cta" data-st-form="lead">${ic('send')}<span>Оставить заявку</span></button>`:''}${b.q!==false?`<button type="button" class="st-cb" data-st-form="q">${ic('help')}<span>Задать вопрос</span></button>`:''}</div>
      ${feat('cppage')?`<p class="st-muted st-hint">Вы уже клиент? Откройте «Кабинет клиента»</p>`:''}${off?`<p class="st-muted">${ic('lock','sm')} Блок скрыт на сайте${ORG.site&&ORG.site.wrOff?': выключен администратором платформы':' на время, пока подписка не оплачена'}</p>`:''}`}
  case 'cab':{if(!feat('cppage'))return o.mode==='edit'?`${ttl}<p class="st-muted">${ic('lock','sm')} Блок виден, когда включена «Страница контрагента по ссылке»</p>`:'';if(o.noForms&&o.mode==='pub')return '';
    return `${ttl}${T_('text','p','st-p','Пояснение')}<form class="st-cab" data-st-cab autocomplete="off"><input class="st-inp mono" name="inn" inputmode="numeric" maxlength="14" placeholder="ИНН из 14 цифр" aria-label="ИНН"><button type="submit" class="st-cb st-cta">${ic('key')}<span>Открыть</span></button></form><p class="st-err" data-st-cab-err hidden></p>`}
  case 'foot':{const ib=b.icons!==false?btns.map(x=>stBtn(x,snap,o,'st-ico st-sm')).join(''):'';return `<div class="st-foot-in">${ib?`<div class="st-row">${ib}</div>`:''}${T_('text','p','st-muted','Своя строка подвала, например часы работы')}</div>`}
  }return ''}
const stSecCls=b=>({head:'st-head',hero:'st-hero',foot:'st-foot'}[b.k]||'st-sec');
// Страница целиком; o.mobile — узкая колонка для просмотра «Телефон»
function stHtml(snap,o={}){const th=snap.theme||{},tp=siteTpl(snap.tpl),style=th.style||tp.style||'std';
  const blocks=snap.blocks.filter(b=>o.mode==='edit'?true:!b.hide);
  const body=blocks.map(b=>{const inner=stBlock(b,snap,o);if(!inner&&o.mode!=='edit')return '';
    return `<section class="st-b ${stSecCls(b)} st-k-${b.k}${b.hide?' st-hid':''}${o.sel===b.id?' st-on':''}" data-sb="${b.id}" id="sb-${b.id}">${o.mode==='edit'&&b.hide?`<span class="st-hidl">${ic('eyeoff','sm')}Скрыт: посетители не видят</span>`:''}<div class="st-in">${inner}</div></section>`}).join('');
  return `<div class="st-wrap${o.mobile?' st-mob':''}"><div class="st st-s-${esc(style)} st-f-${esc(th.font||'inter')} st-r-${esc(th.radius||'m')}${th.dark?' st-dark':''}${o.mode==='edit'?' st-edit':''}" style="--sa:${/^#[0-9a-f]{6}$/i.test(th.accent||'')?th.accent:'#2563eb'}">${body}
    ${o.mode==='edit'||o.mode==='prev'?'':''}<footer class="st-plat"><span>Сайт организации ${esc(ORG.name)} создан на Buhuchet.kg</span><button type="button" class="st-lnk" data-st-report>Пожаловаться</button></footer></div></div>`}
// Чего не хватает перед публикацией (окно проверки, П3): нет кнопок связи, пустые блоки
function siteProblems(snap){const out=[],vis=snap.blocks.filter(b=>!b.hide);
  if(!snap.btns.some(b=>siteBtnShown(b,snap)))out.push('Нет кнопок связи: посетитель не сможет позвонить или написать');
  snap.btns.forEach(b=>{if(!b.off&&siteBtnErr(b))out.push(`Кнопка «${siteBtnCap(b)}»: ${siteBtnErr(b)}`)});
  vis.forEach(b=>{const n=SITE_BL[b.k][1];
    if(['adv','reviews','faq','services','prices','team'].includes(b.k)&&!(b.items||[]).length)out.push(`Пустой блок «${n}»`);
    if(b.k==='gallery'&&!(b.photos||[]).filter(stPhoto).length)out.push('Пустой блок «Фотогалерея»');
    if(b.k==='video'&&!(b.items||[]).filter(x=>siteYt(x.url)).length)out.push('Пустой блок «Видео»');
    if(b.k==='map'&&!siteMapAddr(b))out.push('Блок «Карта»: нет адреса');
    if(b.k==='cab'&&!feat('cppage'))out.push('Блок «Кабинет клиента» не покажется: выключена «Страница контрагента по ссылке»')});
  return out}
