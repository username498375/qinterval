(() => {
  'use strict';
  const C = window.QIntervalCore, H = window.QIntervalHolidays, messages = window.QIntervalI18n;
  const $ = id => document.getElementById(id);
  const LANG_KEY = 'qinterval:language:v1';
  const PRESETS = [4,6,8,10,12,14,16,20];
  let lang = 'es';
  try { const saved = localStorage.getItem(LANG_KEY); if (Object.hasOwn(messages, saved)) lang = saved; } catch (_) { /* private browsing */ }
  let today = C.localToday(), mode = 'elapsed';
  let viewElapsed = {y:today.y,m:today.m};
  let selection = null, dateState = 'empty', interval = {state:'empty'}, nextDate = null;
  let installPrompt = null, offlineReady = false;
  const t = key => messages[lang][key];
  const locale = () => t('locale');
  const same = (a,b) => !!a && !!b && a.y===b.y && a.m===b.m && a.d===b.d;
  const fullName = date => C.displayDate(date, locale(), {weekday:'long', day:'numeric', month:'long', year:'numeric'});
  const monthName = date => C.displayDate({y:date.y,m:date.m,d:1}, locale(), {month:'long',year:'numeric'});
  const weekday = date => t('weekdayNames')[C.mondayIndex(date)];
  const plural = (n, singular, multiple) => `${n} ${t(n===1?singular:multiple)}`;
  function duration(total) {
    const weeks = Math.floor(total/7), days = total%7;
    if (!weeks) return plural(days, 'day','days');
    const join = lang==='es'?' y ':lang==='ca'?' i ':' and ';
    return plural(weeks,'week','weeks') + (days ? join + plural(days,'day','days') : '');
  }
  function setText(id, value) { $(id).textContent = value; }
  function setVisible(id, value) { $(id).hidden = !value; }
  function makeButton(text, attrs = {}) {
    const button = document.createElement('button'); button.type = 'button'; button.textContent = text;
    for (const [k,v] of Object.entries(attrs)) button.setAttribute(k,String(v));
    return button;
  }
  const monthButtons = Array.from({length:12}, (_,i) => {
    const button = makeButton('', {'data-month':i+1, 'aria-pressed':false});
    button.addEventListener('click', () => {
      refreshToday();
      const y = C.inferYear(i+1,today);
      if (viewElapsed.y !== y || viewElapsed.m !== i+1) {
        viewElapsed = {y,m:i+1}; selection = null; dateState = 'empty'; $('date-input').value = '';
      }
      render();
    });
    $('months').append(button); return button;
  });
  const presetButtons = PRESETS.map(w => {
    const button = makeButton(`Q${w}`, {'aria-pressed':false, 'data-weeks':w});
    button.addEventListener('click', () => {
      refreshToday(); $('interval-input').value = String(w); handleInterval();
    });
    $('presets').append(button); return button;
  });
  function updateLanguage() {
    document.documentElement.lang = lang;
    document.querySelectorAll('[data-i18n]').forEach(node => { node.textContent=t(node.dataset.i18n); });
    document.querySelectorAll('[data-lang]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.lang===lang)));
    $('language').setAttribute('aria-label',t('language'));
    $('date-input').setAttribute('aria-label',t('dateInput'));
    $('interval-input').setAttribute('aria-label',t('intervalInput'));
    $('months').setAttribute('aria-label',t('months'));
    $('mode').setAttribute('aria-label',t('mode'));
    $('presets').setAttribute('aria-label',t('shortcuts'));
    $('calendar').setAttribute('aria-label',t('calendar'));
    $('holiday-list').setAttribute('aria-label',t('holidayInfo'));
    $('date-input').placeholder = lang==='en'?'DD/MM':'DD/MM';
    monthButtons.forEach((b,i) => {b.textContent=t('monthLabels')[i]; b.setAttribute('aria-label',C.displayDate({y:today.y,m:i+1,d:1},locale(),{month:'long'}));});
    $('weekdays').replaceChildren(...t('weekdays').map((day,i)=>{const s=document.createElement('span');s.textContent=day;s.title=t('weekdayNames')[i];return s;}));
  }
  function refreshToday() {
    const now = C.localToday();
    if (same(today, now)) return false;
    const previous = today;
    today = now;
    if (selection) {
      if (C.difference(today, selection)>0) { selection=null; dateState='future'; }
      else $('date-input').value=C.shortDate(selection, selection.y!==C.inferYear(selection.m,today));
    } else if (viewElapsed.y===previous.y && viewElapsed.m===previous.m) {
      viewElapsed={y:today.y,m:today.m};
    } else viewElapsed.y=C.inferYear(viewElapsed.m,today);
    computeNext();
    return true;
  }
  function computeNext() {
    nextDate = null;
    if (interval.state==='valid') {
      try { nextDate=C.addDays(today,interval.total); } catch (_) { interval={state:'invalid'}; }
    }
  }
  function handleDate() {
    refreshToday();
    const parsed = C.parseDate($('date-input').value,today);
    dateState = parsed.state;
    selection = parsed.state==='valid' ? parsed.date : null;
    if (selection) viewElapsed = {y:selection.y,m:selection.m};
    render();
  }
  function handleInterval() {
    refreshToday(); interval = C.parseInterval($('interval-input').value); computeNext(); render();
  }
  function selectDay(date) {
    refreshToday();
    if (C.difference(today,date)>0) {render();return;}
    selection=date;dateState='valid';viewElapsed={y:date.y,m:date.m};
    $('date-input').value=C.shortDate(date, date.y!==C.inferYear(date.m,today));
    render();
  }
  function renderErrors() {
    let error = '';
    if (dateState==='future') error=t('futureDate'); else if (dateState==='invalid') error=t('invalidDate');
    setText('date-error',error);setVisible('date-error',!!error);$('date-input').setAttribute('aria-invalid',String(!!error));
    const intervalError = interval.state==='invalid'?t('invalidInterval'):'';
    setText('interval-error',intervalError);setVisible('interval-error',!!intervalError);$('interval-input').setAttribute('aria-invalid',String(!!intervalError));
  }
  function renderResult() {
    const target=mode==='elapsed'?selection:nextDate;
    setText('result-label',t(mode==='elapsed'?'elapsedResult':'nextResult'));
    $('result').dataset.state=target?'valid':(mode==='elapsed'?dateState:interval.state);
    if (!target) {
      setText('result-main','—');setText('result-detail',t(mode==='elapsed'?'chooseDate':'chooseInterval'));
      setVisible('result-extra',false);setVisible('result-holiday',false);return;
    }
    if (mode==='elapsed') {
      const days=C.difference(selection,today);
      setText('result-main',C.notation(days));
      setText('result-detail',`${duration(days)} · ${days} ${t('daysTotal')}`);
      setText('result-extra',`${t('from')} ${C.shortDate(selection)}`);
    } else {
      setText('result-main',C.shortDate(target));
      setText('result-detail',`${weekday(target)} · ${C.notation(interval.total)}`);
      setText('result-extra',`${interval.total} ${t('daysFromToday')}`);
    }
    setVisible('result-extra',true);
    const holiday=H.lookup(target,lang);
    setVisible('result-holiday',!!holiday);
    $('result-holiday').className='result-holiday'+(holiday?.scope==='regional'?' regional':'');
    setText('result-holiday',holiday?`${t(holiday.scope)} · ${holiday.name}`:'');
  }
  function renderCalendar() {
    const target=mode==='elapsed'?selection:nextDate;
    const view=mode==='elapsed'?viewElapsed:(nextDate||today);
    const active=document.activeElement;
    const focusedDay=active && active.dataset && active.dataset.date;
    const activeInCalendar=active && $('calendar').contains(active);
    setText('calendar-title',monthName(view));
    const cells=[];
    const first=C.mondayIndex({y:view.y,m:view.m,d:1});
    const length=C.monthLength(view.y,view.m);
    for(let i=0;i<first;i++){const blank=document.createElement('span');blank.className='cell placeholder';blank.setAttribute('aria-hidden','true');cells.push(blank);}
    for(let d=1;d<=length;d++){
      const date={y:view.y,m:view.m,d};
      const selected=same(date,target), isToday=same(date,today), future=C.difference(today,date)>0;
      const holiday=H.lookup(date,lang), weekend=C.mondayIndex(date)>=5;
      const a11y=[fullName(date),holiday?.name,isToday?t('today'):null,selected?t('selected'):null].filter(Boolean).join(', ');
      const cell=mode==='elapsed'?makeButton(d,{'data-date':C.iso(date),'aria-pressed':selected,'aria-label':a11y}):document.createElement('span');
      if(mode==='elapsed') {cell.disabled=future;cell.addEventListener('click',()=>selectDay(date));}
      else {cell.textContent=d;cell.setAttribute('aria-label',a11y);cell.setAttribute('role','img');}
      if(isToday)cell.setAttribute('aria-current','date');
      cell.className=['cell',selected?'selected':'',isToday?'today':'',weekend?'weekend':'',mode==='elapsed'&&future?'future':'',holiday?`holiday-${holiday.scope}`:''].filter(Boolean).join(' ');
      if(holiday)cell.title=`${holiday.name} · ${t(holiday.scope)}`;
      cells.push(cell);
    }
    $('calendar').replaceChildren(...cells);
    if(activeInCalendar && focusedDay){const cell=cells.find(c=>c.dataset.date===focusedDay);if(cell&&!cell.disabled)cell.focus({preventScroll:true});}
    setText('legend-selection',t(mode==='elapsed'?'lastDate':'nextResult'));
    const holidays=H.forMonth(view.y,view.m,lang);
    $('holiday-list').replaceChildren(...holidays.map(h=>{
      const li=document.createElement('li');li.className=h.scope;
      const strong=document.createElement('strong');strong.textContent=`${h.d} · `;
      li.append(strong,document.createTextNode(h.name));return li;
    }));
    const note=!H.supports(view.y)?t('holidayCoverage'):(view.y===2025&&holidays.length?t('holidays2025'):'');
    setText('holiday-note',note);setVisible('holiday-note',!!note);
  }
  function render() {
    setText('today',`${t('today')}: ${weekday(today)}, ${C.shortDate(today)}`);
    document.querySelectorAll('[data-mode]').forEach(b=>b.setAttribute('aria-pressed',String(b.dataset.mode===mode)));
    setVisible('elapsed-panel',mode==='elapsed');setVisible('next-panel',mode==='next');
    monthButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(viewElapsed.m===i+1)));
    presetButtons.forEach((b,i)=>b.setAttribute('aria-pressed',String(interval.state==='valid'&&interval.weeks===PRESETS[i]&&interval.days===0)));
    renderErrors(); renderResult(); renderCalendar();
    setText('offline',t('offlineReady'));setVisible('offline',offlineReady);
    setVisible('install',!!installPrompt);
  }
  $('date-input').addEventListener('input',handleDate);
  $('interval-input').addEventListener('input',handleInterval);
  document.querySelectorAll('[data-mode]').forEach(b=>b.addEventListener('click',()=>{refreshToday();mode=b.dataset.mode;render();}));
  document.querySelectorAll('[data-lang]').forEach(b=>b.addEventListener('click',()=>{
    lang=b.dataset.lang;try{localStorage.setItem(LANG_KEY,lang);}catch(_){};refreshToday();updateLanguage();render();
  }));
  function refreshIfNeeded(){if(refreshToday())render();}
  window.addEventListener('focus',refreshIfNeeded);
  document.addEventListener('visibilitychange',()=>{if(!document.hidden)refreshIfNeeded();});
  setInterval(refreshIfNeeded,30000);
  window.addEventListener('beforeinstallprompt',event=>{event.preventDefault();installPrompt=event;render();});
  window.addEventListener('appinstalled',()=>{installPrompt=null;render();});
  $('install').addEventListener('click',async()=>{if(!installPrompt)return;const prompt=installPrompt;installPrompt=null;render();try{await prompt.prompt();await prompt.userChoice;}catch(_){};});
  updateLanguage();render();
  if ('serviceWorker' in navigator && window.isSecureContext) {
    navigator.serviceWorker.register('./sw.js',{scope:'./'}).then(()=>navigator.serviceWorker.ready).then(()=>{offlineReady=true;render();}).catch(error=>console.warn('QInterval: offline unavailable',error));
  }
})();
