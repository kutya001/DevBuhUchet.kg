'use strict';
// Модуль «Главная»
/* ═════════════ Главная ═════════════ */
function plate({icon,color,label,value,unit,sub,on,id}){return `<button class="plate ${on?'on':''}" data-plate="${id}"><span class="pl-top"><span class="pl-dot ${color}">${ic(icon)}</span>${esc(label)}</span><span class="pl-val">${value}${unit?`<small>${unit}</small>`:''}</span>${sub?`<span class="pl-sub">${sub}</span>`:''}</button>`}
function homeTabs(){return [{id:'today',label:'Сводка',icon:'home'},feat('fee')&&can('fee')?{id:'analytics',label:'Аналитика',icon:'chart'}:null,can('staffStats')?{id:'act',label:'Активность',icon:'users'}:null]}
function renderHome(body,tab){
  if(tab==='analytics')return renderAnalytics(body);
  if(tab==='act')return renderHomeAct(body);
  const u=me();const vr=visReports();const[w0,w1]=weekRange();
  // Как во вкладке «На неделе»: у приостановленных контрагентов сроков нет, у отчётов «Уплата» сдавать нечего, оплатить можно только указанную сумму
  const live=r=>!CPM[r.cp].paused;
  const ovRep=vr.filter(r=>r.overdue),ovPay=vr.filter(r=>r.payOverdue);
  const wkSub=vr.filter(r=>live(r)&&!tR(r).payOnly&&OPEN.has(r.status)&&r.due>=w0&&r.due<=w1),wkPay=vr.filter(r=>live(r)&&feat('taxpay')&&['Не оплачено','Оплачено частично'].includes(r.payStatus)&&r.sum>0&&r.payDue>=w0&&r.payDue<=w1);
  const waiting=repWaitList();
  const myTasks=feat('tasks')?allTasks().filter(t=>t.exec===S.me&&taskOpen(t)&&t.date<=TODAY):[];
  const d=D(TODAY);
  // 17.11.2026 («Меньше текста», ТЗ п. 9): без «Вы видите всю организацию» и дат недели (они в плашке); у сотрудника — метка «Только мои»
  let h=`<div class="hello"><span>Сегодня <b>${d.getUTCDate()} ${MONTHS_G[d.getUTCMonth()]}, ${DOW[d.getUTCDay()]}</b></span>${seeAll('reports')?'':`<span class="tag" title="Вы видите только своих контрагентов и свои отчёты">Только мои</span>`}${isWeekend()?`<span class="faint">выходной ${tipI(`Показана ближайшая рабочая неделя: ${fmtD(w0).slice(0,5)}–${fmtD(w1).slice(0,5)}`)}</span>`:''}</div>`;
  // Организация без контрагентов: та же сводка с нулями и одна строка-подсказка
  if(!CPS.length)h+=`<div class="note fe-note">${ic('building')}<span class="grow">Добавьте контрагентов, чтобы здесь появились сроки и суммы.</span>${can('createCp')||can('cpImport')?`<button class="btn cta sm" data-goto="cps.all">${ic('plus','sm')}Перейти к контрагентам</button>`:''}</div>`;
  h+=`<div class="plates">
   ${plate({id:'ovr',icon:'alert',color:ovRep.length?'red':'green',label:'Просрочено отчётов',value:ovRep.length,sub:ovRep.length?'срок прошёл, отчёт не сдан':'всё сдано в срок'})}
   ${feat('taxpay')?plate({id:'ovp',icon:'wallet',color:ovPay.length?'red':'green',label:'Просрочено оплат',value:ovPay.length,sub:ovPay.length?som(ovPay.reduce((a,r)=>a+r.sum-r.paid,0))+' не оплачено':'долгов в бюджет нет'}):''}
   ${plate({id:'wks',icon:'send',color:'yellow',label:'Сдать на этой неделе',value:wkSub.length,sub:'до '+fmtD(w1)})}
   ${feat('taxpay')?plate({id:'wkp',icon:'coins',color:'yellow',label:'Оплатить на этой неделе',value:wkPay.length,sub:som(wkPay.reduce((a,r)=>a+r.sum-r.paid,0))}):''}
   ${repConfOn()?plate({id:'wait',icon:'hourglass',color:'blue',label:'Ожидают подтверждения',value:waiting.length,sub:can('repConfirm')?'сданы, ждут вашего подтверждения':'сданы, ждут старшего бухгалтера'}):''}
   ${feat('tasks')&&can('tasksConfirm')?(()=>{const pd=allTasks().filter(t=>taskPend(t)&&t.exec!==S.me);return plate({id:'tpend',icon:'hourglass',color:pd.length?'purple':'green',label:'Ждут подтверждения',value:pd.length,sub:pd.length?'выполненные задачи сотрудников':'подтверждать нечего'})})():''}
   ${kMissOk()?(()=>{const k=kMissCnt();return plate({id:'kmiss',icon:'gauge',color:k.n?(k.over?'red':'yellow'):'green',label:'Не заполнены показатели',value:k.n,sub:k.n?(k.over?'контрагентов, есть просроченные месяцы':'контрагентов, срок ещё не прошёл'):'всё внесено'})})():''}
   ${feat('tasks')?plate({id:'tsk',icon:'task',color:'purple',label:'Мои задачи на сегодня',value:myTasks.length,sub:myTasks.filter(t=>t.date<TODAY).length?myTasks.filter(t=>t.date<TODAY).length+' просрочено':'включая просроченные'}):''}
  </div>`;
  const month=ym(TODAY);
  const people=(seeAll('reports')?EMP.filter(e=>e.active&&e.role!=='owner'):[u]);
  const prog=people.map(e=>{const rs=REPORTS.filter(r=>!r.superseded&&r.resp===e.id&&ym(r.due)===month&&r.status!=='Не требуется');const done=rs.filter(r=>r.status==='Сдан').length;return {e,done,all:rs.length}}).filter(x=>x.all);
  // Доработки 29.11.2026: «Ждут моих действий», календарь всех событий со срезом дня; «Ближайшие сроки сдачи» и «Мои задачи на сегодня» показывает срез «Сегодня»
  h+=homeActHtml();
  h+=`<div class="box home-cal"><h3>Календарь<span class="grow"></span></h3><div id="home-cal"></div></div>`;
  const deb=feat('fee')&&can('fee')?visCps().filter(c=>c.feeDebt>0):[];
  h+=`<div class="cols2"><div class="box"><h3>Отчёты со сроком в этом месяце: сдано</h3>${prog.map(p=>`<div class="prog"><span style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.e.short)}</span><div class="bar" role="progressbar" aria-valuenow="${p.done}" aria-valuemax="${p.all}"><i style="width:${Math.round(p.done/p.all*100)}%"></i></div><span class="n">${p.done} из ${p.all}</span></div>`).join('')||'<div class="muted">Нет отчётов со сроком в этом месяце.</div>'}</div>
  ${deb.length?`<div class="box"><h3>Должники по обслуживанию<span class="grow"></span><button class="linkbtn" data-goto="cps.debtors" style="text-transform:none;letter-spacing:0;font-size:12.5px">Открыть список</button></h3><div class="row"><span class="pl-val" style="font-size:22px">${som(deb.reduce((a,c)=>a+c.feeDebt,0))}</span><span class="muted">${deb.length} ${plural(deb.length,'контрагент','контрагента','контрагентов')}</span></div></div>`:'<div></div>'}</div>`;
  body.innerHTML=h;
  calRender($('#home-cal',body),'home');
  body.onclick=e=>{let b;if(e.target.closest('.calw'))return;
    if(b=e.target.closest('[data-plate]')){const id=b.dataset.plate;
      if(id==='ovr')go('reports','overdue',{ovk:{type:'enum',vals:['Сдача','Сдача и оплата']}});if(id==='ovp')go('reports','overdue',{ovk:{type:'enum',vals:['Оплата','Сдача и оплата']}});
      if(id==='wks')go('reports','week',{status:{type:'enum',vals:['К сдаче','В работе','Требует исправления']},due:{type:'date',from:w0,to:w1}});if(id==='wkp')go('reports','week',{paystatus:{type:'enum',vals:['Не оплачено','Оплачено частично']},paydue:{type:'date',from:w0,to:w1},sum:{type:'num',from:0.01}});
      if(id==='wait')go('reports','waiting');if(id==='kmiss')go('kpi','missing');if(id==='tpend'){go('tasks',can('tasksAll')?'all':'mine',{status:{type:'enum',vals:['На подтверждении']}});return}if(id==='tsk'){S.taskView='day';go('tasks','mine',{date:{type:'date',from:null,to:TODAY},open:{type:'enum',vals:['Да']}})}return}
    if(b=e.target.closest('[data-hact]')){homeActRun(b.dataset.hact);return}
    if(b=e.target.closest('[data-hmore]')){S.homeActAll=!S.homeActAll;renderPage();return}
    if(b=e.target.closest('[data-goto]')){const[a,t]=b.dataset.goto.split('.');go(a,t);return}
    if(b=e.target.closest('[data-rep]')){openReport(REPORTS.find(r=>r.id===+b.dataset.rep));return}
    if(b=e.target.closest('[data-task]')){openTask(allTasks().find(t=>t.id===b.dataset.task));return}
  };
  body.onkeydown=e=>{if(e.key==='Enter'&&e.target.matches('.li'))e.target.click()};
}


/* «Ждут моих действий» (доработки 29.11.2026): что вернули мне, что ждёт моего подтверждения, остановленные повторы моих задач. Пусто — блока нет */
function homeActList(){const out=[];
  visReports().filter(r=>r.resp===S.me&&r.status==='Требует исправления'&&!r.superseded).forEach(r=>out.push({k:'r'+r.id,icon:'refresh',color:'red',t1:`${T[r.t].short} · ${CPM[r.cp].name}`,t2:'Отчёт вернули на исправление',d:r.due}));
  if(feat('tasks')){allTasks().filter(t=>t.exec===S.me&&t.status==='На доработке').forEach(t=>out.push({k:'t'+t.id,icon:'refresh',color:'red',t1:t.title,t2:'Задачу вернули на доработку'+(t.rework?': '+t.rework:''),d:t.date}));
    allTasks().filter(t=>taskPend(t)&&!taskConfWhy(t)).forEach(t=>out.push({k:'t'+t.id,icon:'hourglass',color:'purple',t1:t.title,t2:`Ждёт вашего подтверждения · выполнил ${empName(t.exec)||'—'}`,d:t.doneAt||t.date}));
    if(typeof TSER!=='undefined')TSER.filter(s=>s.state==='Остановлена'&&(s.by===S.me||s.tpl.exec===S.me)).forEach(s=>out.push({k:'s'+s.id,icon:'repeat',color:'orange',t1:s.tpl.title,t2:'Повтор остановлен'+(s.why?': '+s.why:''),d:s._ua||''}))}
  if(repConfOn()&&can('repConfirm'))repWaitList().filter(r=>!(typeof tgConfOwn==='function'&&tgConfOwn(r))&&!CPM[r.cp].archived).forEach(r=>out.push({k:'r'+r.id,icon:'hourglass',color:'blue',t1:`${T[r.t].short} · ${CPM[r.cp].name}`,t2:`Сдан, ждёт вашего подтверждения · ${empName(r.resp)||'—'}`,d:r.subAt||r.due}));
  return out}
function homeActHtml(){const l=homeActList();if(!l.length)return '';const all=!!S.homeActAll,show=all?l:l.slice(0,5);
  return `<div class="box home-act"><h3>Ждут моих действий<span class="pill sm">${l.length}</span><span class="grow"></span>${l.length>5?`<button class="linkbtn" data-hmore style="text-transform:none;letter-spacing:0;font-size:12.5px">${all?'Свернуть':'Показать все'}</button>`:''}</h3><div class="list">${show.map(x=>`<div class="li" data-hact="${x.k}" tabindex="0"><span class="pl-dot ${x.color}">${ic(x.icon)}</span><div class="grow"><div class="t1">${esc(x.t1)}</div><div class="t2">${esc(x.t2)}</div></div></div>`).join('')}</div></div>`}
function homeActRun(k){const id=k.slice(1);if(k[0]==='r')return openReport(REPORTS.find(r=>r.id===+id));if(k[0]==='t')return openTask(allTasks().find(t=>t.id===id));if(k[0]==='s')return calSerDlg(TSER.find(s=>s.id===id))}
