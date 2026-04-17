// ============================================================
// RE-CORE HUB · PROTOTYPE LOGIC
// ============================================================

const state = {
  activeTab: 'overview',
  events: [],
  modules: {
    ccs:    {name:'CCS · Амин-абсорбция',           sub:'Улавливание CO₂ · Модуль 01', state:'online', throttle:92, output:'0.80 Mt/год', outputLabel:'CO₂ улавл.',      secondary:'$175', secondaryLabel:'CAPEX/т',      tertiary:'88%', tertiaryLabel:'эффект.', quaternary:'320 т/ч', quaternaryLabel:'захват'},
    saf:    {name:'SAF · Co-processing',             sub:'Биотопливо · Модуль 02',     state:'online', throttle:97, output:'220 kт/год',  outputLabel:'SAF объём',       secondary:'+$280', secondaryLabel:'премия/т',  tertiary:'85%', tertiaryLabel:'инфрастр.', quaternary:'612 т/д', quaternaryLabel:'сегодня'},
    h2:     {name:'H₂ · PEM электролиз',             sub:'Зелёный водород · Модуль 03', state:'online', throttle:85, output:'8 kт/год',    outputLabel:'H₂ произв.',      secondary:'50', secondaryLabel:'МВт мощн.',     tertiary:'40%', tertiaryLabel:'доля H₂',   quaternary:'22.4 т/д', quaternaryLabel:'сегодня'},
    digital:{name:'Re-Core Hub · IIoT',              sub:'Цифровой мониторинг · Модуль 04', state:'online', throttle:100, output:'137',       outputLabel:'сенсоров',        secondary:'94%', secondaryLabel:'вода · цикл', tertiary:'$14M/г', tertiaryLabel:'OPEX экон.', quaternary:'0', quaternaryLabel:'инциденты'},
  },
  sensors: [
    {id:'B-01',  name:'Стек FCC · CO₂',      unit:'т/ч',  val:142, min:100, max:200, zone:'normal'},
    {id:'B-04',  name:'Стек SMR · CO₂',      unit:'т/ч',  val:48,  min:30,  max:80,  zone:'normal'},
    {id:'B-12',  name:'Амин · температура',  unit:'°C',   val:118, min:100, max:140, zone:'normal'},
    {id:'W-03',  name:'Сток · TOC',          unit:'мг/л', val:18,  min:0,   max:50,  zone:'normal'},
    {id:'A-07',  name:'Периметр · SO₂',      unit:'мг/м³',val:0.018, min:0, max:0.05, zone:'normal'},
    {id:'A-12',  name:'Периметр · NOx',      unit:'мг/м³',val:0.032, min:0, max:0.085,zone:'normal'},
    {id:'H-02',  name:'PEM · давление H₂',   unit:'бар',  val:32,  min:28,  max:36,  zone:'normal'},
    {id:'F-05',  name:'SAF · выход',         unit:'т/ч',  val:25.5,min:20,  max:30,  zone:'normal'},
  ],
  airStations:[
    {id:'Жилгородок',    so2:0.016, nox:0.028, voc:0.044, pm:11, status:'ok'},
    {id:'Нурсат',        so2:0.019, nox:0.034, voc:0.053, pm:13, status:'ok'},
    {id:'Привокзальный', so2:0.022, nox:0.039, voc:0.062, pm:15, status:'ok'},
    {id:'Балыкши',       so2:0.027, nox:0.041, voc:0.071, pm:18, status:'ok'},
    {id:'Жумыскер-2',    so2:0.015, nox:0.025, voc:0.041, pm:10, status:'ok'},
  ],
  waterStreams:[
    {name:'Впуск · р. Урал',     flow:420, toc:4,  oil:'<0.1', status:'ok'},
    {name:'Tazalyq · вход',       flow:180, toc:42, oil:'0.8',  status:'ok'},
    {name:'Tazalyq · выход',      flow:170, toc:6,  oil:'<0.1', status:'ok'},
    {name:'Замкнутый цикл',       flow:2040,toc:2,  oil:'<0.1', status:'ok'},
    {name:'Сброс в городск. КОС', flow:10,  toc:8,  oil:'<0.1', status:'ok'},
  ],
  filter:'all',
  trendData: [],
};

// ============================================================
// CLOCK & SESSION
// ============================================================
function tickClock(){
  const now = new Date();
  const hh = String(now.getHours()).padStart(2,'0');
  const mm = String(now.getMinutes()).padStart(2,'0');
  const ss = String(now.getSeconds()).padStart(2,'0');
  document.getElementById('clock').textContent = `${hh}:${mm}:${ss}`;
  document.getElementById('ping').textContent = `${120 + Math.floor(Math.random()*20)} мс`;
}
setInterval(tickClock, 1000);
tickClock();

// ============================================================
// TABS
// ============================================================
function switchTab(name){
  state.activeTab = name;
  document.querySelectorAll('.nav-item').forEach(n => n.classList.toggle('active', n.dataset.tab === name));
  document.querySelectorAll('.tab').forEach(t => t.classList.toggle('active', t.dataset.tab === name));
  if(name === 'emissions') initEmissionsCharts();
  if(name === 'public') initPublicCharts();
  if(name === 'modules') renderModules();
  if(name === 'events') renderFullEventLog();
}
document.querySelectorAll('.nav-item').forEach(n => n.addEventListener('click', () => switchTab(n.dataset.tab)));
document.querySelectorAll('[data-goto]').forEach(b => b.addEventListener('click', () => switchTab(b.dataset.goto)));
document.querySelectorAll('[data-sim]').forEach(b => b.addEventListener('click', () => simEvent(b.dataset.sim)));
document.querySelectorAll('[data-filter]').forEach(b => b.addEventListener('click', () => filterEvents(b.dataset.filter)));

// ============================================================
// SPARK LINES
// ============================================================
function renderSpark(id, data, max){
  const el = document.getElementById(id);
  if(!el) return;
  el.innerHTML = '';
  data.forEach(v => {
    const s = document.createElement('span');
    s.style.height = `${Math.max(10, (v/max)*100)}%`;
    el.appendChild(s);
  });
}

function randArr(n, min, max){
  return Array.from({length:n}, () => min + Math.random() * (max - min));
}

// ============================================================
// LIVE KPI UPDATES (overview)
// ============================================================
function tickKPIs(){
  const co2 = 138 + Math.random() * 10;
  document.getElementById('kpi-co2').textContent = co2.toFixed(1);
  renderSpark('spark-co2', randArr(24, 120, 155), 180);

  const saf = 600 + Math.floor(Math.random() * 30);
  document.getElementById('kpi-saf').textContent = saf;
  renderSpark('spark-saf', randArr(24, 580, 640), 700);

  const h2 = 22 + Math.random() * 1.2;
  document.getElementById('kpi-h2').textContent = h2.toFixed(1);
  renderSpark('spark-h2', randArr(24, 20, 24), 30);

  const h2o = 93.9 + Math.random() * 0.4;
  document.getElementById('kpi-h2o').textContent = h2o.toFixed(1);
  renderSpark('spark-h2o', randArr(24, 92, 95), 100);
}
tickKPIs();
setInterval(tickKPIs, 1500);

// ============================================================
// MINI SENSOR GRID (overview)
// ============================================================
function renderMiniSensors(){
  const grid = document.getElementById('miniSensorGrid');
  if(!grid) return;
  grid.innerHTML = '';
  state.sensors.forEach(s => {
    const drift = (Math.random() - 0.5) * (s.max - s.min) * 0.04;
    s.val = Math.max(s.min * 0.9, Math.min(s.max * 1.1, s.val + drift));
    const pct = (s.val - s.min) / (s.max - s.min);
    let zone = 'normal';
    if(pct > 1) zone = 'alert';
    else if(pct > 0.85) zone = 'warn';
    s.zone = zone;

    const el = document.createElement('div');
    el.className = 'sensor' + (zone === 'alert' ? ' alert' : zone === 'warn' ? ' warn' : '');
    el.innerHTML = `
      <div class="sensor-id">${s.id}</div>
      <div class="sensor-name">${s.name}</div>
      <div class="sensor-val">${formatSensor(s.val, s.unit)}<span style="font-size:10px;color:var(--ink-dim);margin-left:4px">${s.unit}</span></div>
      <div class="sensor-meta"><span>мин ${s.min}</span><span>макс ${s.max}</span></div>
    `;
    grid.appendChild(el);
  });
}
function formatSensor(v, unit){
  if(unit === 'мг/м³' || unit === 'мг/л') return v.toFixed(3);
  if(unit === 'т/ч' || unit === '°C' || unit === 'бар') return v.toFixed(1);
  return Math.round(v);
}
renderMiniSensors();
setInterval(renderMiniSensors, 2000);

// ============================================================
// CHART.JS DEFAULTS
// ============================================================
const HAS_CHART = (typeof Chart !== 'undefined');
if(HAS_CHART){
  Chart.defaults.color = 'rgba(138,144,137,0.9)';
  Chart.defaults.borderColor = 'rgba(242,239,232,0.08)';
  Chart.defaults.font.family = 'JetBrains Mono, monospace';
  Chart.defaults.font.size = 10;
}

const CHART_COLORS = {
  accent:'#d4ff3a', danger:'#ff6b35', ok:'#3ad4c6', warn:'#ffb84a', info:'#c9b48a',
  bg:'#0a0e0c', bgPanel:'#0f1513', ink:'#f2efe8', dim:'#8a9089'
};

// ============================================================
// OVERVIEW CHARTS
// ============================================================
const co2Balance = HAS_CHART && new Chart(document.getElementById('co2BalanceChart'), {
  type:'doughnut',
  data:{
    labels:['Улавливается CCS','SAF замещение','Зелёный H₂','Эффект.','Остаточные'],
    datasets:[{
      data:[58, 11, 18, 8, 5],
      backgroundColor:[CHART_COLORS.accent, CHART_COLORS.ok, CHART_COLORS.info, '#7a8075', 'rgba(255,107,53,0.6)'],
      borderColor:CHART_COLORS.bgPanel, borderWidth:2,
    }]
  },
  options:{
    responsive:true, maintainAspectRatio:false,
    cutout:'62%',
    plugins:{legend:{position:'right',labels:{font:{size:10},padding:6,usePointStyle:true,pointStyle:'rect'}}}
  }
});

const trendLabels = Array.from({length:24}, (_, i) => `${String((new Date().getHours() - 23 + i + 24) % 24).padStart(2,'0')}:00`);
const trendData = trendLabels.map((_, i) => 135 + Math.sin(i/3) * 8 + (Math.random() - 0.5) * 10);
const baselineData = trendLabels.map(() => 160);

const trendChart = HAS_CHART && new Chart(document.getElementById('trendChart'), {
  type:'line',
  data:{
    labels:trendLabels,
    datasets:[
      {label:'Baseline 2025',data:baselineData,borderColor:CHART_COLORS.danger,borderDash:[4,4],borderWidth:1.5,pointRadius:0,tension:0},
      {label:'Текущий день',data:trendData,borderColor:CHART_COLORS.accent,backgroundColor:'rgba(212,255,58,0.08)',borderWidth:2,pointRadius:0,tension:0.4,fill:true},
    ]
  },
  options:{
    responsive:true, maintainAspectRatio:false,
    interaction:{mode:'index',intersect:false},
    scales:{
      y:{beginAtZero:false,title:{display:true,text:'т CO₂/ч',color:CHART_COLORS.dim,font:{size:10}}},
      x:{ticks:{maxRotation:0,autoSkip:true,maxTicksLimit:12}}
    },
    plugins:{legend:{labels:{usePointStyle:true,pointStyle:'rect'}}}
  }
});

setInterval(() => {
  if(!trendChart) return;
  trendData.shift();
  trendData.push(135 + Math.sin(Date.now()/5000) * 8 + (Math.random() - 0.5) * 10);
  const newLabel = `${String(new Date().getHours()).padStart(2,'0')}:${String(new Date().getMinutes()).padStart(2,'0')}`;
  trendLabels.shift();
  trendLabels.push(newLabel);
  trendChart.update('none');
}, 4000);

// ============================================================
// EVENTS
// ============================================================
const eventTemplates = {
  sensor_spike: {level:'warn', msg:'Сенсор B-12 · температура выше нормы на 3.2°C', src:'CCS · Амин'},
  valve_predict:{level:'info', msg:'Predictive · клапан K-3 требует ТО через 168 часов', src:'Re-Core ML'},
  water_alert:  {level:'crit', msg:'Tazalyq · TOC выход превысил 50 мг/л · 57.3', src:'W-11'},
  ccs_degraded: {level:'warn', msg:'CCS · эффективность упала до 82% (норма >86%)', src:'Модуль 01'},
  resolve:      {level:'ok', msg:'Инцидент закрыт · параметры в норме', src:'Оператор'},
};

const baseEvents = [
  {time:'-15м', level:'ok', msg:'Калибровка сенсора A-07 завершена', src:'Техобслуж.'},
  {time:'-42м', level:'info', msg:'SAF partida отгружена · 84 т для Turkish Airlines', src:'Логистика'},
  {time:'-1ч 18м', level:'ok', msg:'Смена оператора · Ибраев → Шарипов', src:'Диспетчер'},
  {time:'-2ч 04м', level:'warn', msg:'Periodic · pressure drop на амин-колонне C-2 (−0.4 бар)', src:'CCS'},
  {time:'-2ч 31м', level:'ok', msg:'Автомат. ребаланс · H₂ микс 38% → 41% зелёный', src:'Re-Core ML'},
  {time:'-3ч 12м', level:'info', msg:'Public portal · 89 новых обращений обработано', src:'Коммуникации'},
  {time:'-4ч 45м', level:'ok', msg:'SMR → PEM переключение плановое', src:'H₂ модуль'},
  {time:'-6ч 02м', level:'warn', msg:'Колебание тарифа ВИЭ · ветер 48 → 42 МВт', src:'Samruk-Energy'},
  {time:'-8ч 19м', level:'ok', msg:'Вода · ночной анализ · все показатели в норме', src:'Лаборатория'},
  {time:'-12ч', level:'info', msg:'ETS report · отправлен в Минэкологии', src:'Комплаенс'},
];

state.events = [...baseEvents];

function renderEvent(e, container, animate=false){
  const el = document.createElement('div');
  el.className = 'event ' + e.level + (animate ? ' new' : '');
  el.innerHTML = `
    <div class="event-time">${e.time}</div>
    <div class="event-level ${e.level}">${e.level === 'crit' ? 'КРИТ' : e.level === 'warn' ? 'ПРЕДУПР' : e.level === 'info' ? 'ИНФО' : 'OK'}</div>
    <div class="event-msg">${e.msg}</div>
    <div class="event-src">${e.src}</div>
  `;
  container.prepend(el);
}
function renderOverviewEvents(){
  const c = document.getElementById('overviewEvents');
  c.innerHTML = '';
  state.events.slice(0, 6).forEach(e => renderEvent(e, c));
}
function renderFullEventLog(){
  const c = document.getElementById('fullEventLog');
  if(!c) return;
  c.innerHTML = '';
  state.events
    .filter(e => state.filter === 'all' || state.filter === e.level)
    .forEach(e => renderEvent(e, c));
}
function filterEvents(f){
  state.filter = f;
  renderFullEventLog();
}
renderOverviewEvents();
renderFullEventLog();

function simEvent(type){
  const t = eventTemplates[type];
  if(!t) return;
  const ev = {time:'сейчас', level:t.level, msg:t.msg, src:t.src};
  state.events.unshift(ev);
  renderOverviewEvents();
  if(document.querySelector('.tab[data-tab="events"].active')) renderFullEventLog();
  const badge = document.getElementById('eventBadge');
  const count = state.events.filter(e => e.time === 'сейчас' && (e.level === 'warn' || e.level === 'crit')).length;
  badge.textContent = count;
  if(t.level === 'crit'){
    document.getElementById('globalStatus').className = 'status-dot crit';
    document.getElementById('globalStatusText').textContent = 'КРИТИЧЕСКИЙ ИНЦИДЕНТ';
  } else if(t.level === 'warn'){
    document.getElementById('globalStatus').className = 'status-dot warn';
    document.getElementById('globalStatusText').textContent = 'ПРЕДУПРЕЖДЕНИЕ';
  } else if(t.level === 'ok'){
    document.getElementById('globalStatus').className = 'status-dot';
    document.getElementById('globalStatusText').textContent = 'ВСЕ СИСТЕМЫ В НОРМЕ';
  }
  document.getElementById('evt-active').textContent = count;
}

// ============================================================
// MODULES
// ============================================================
function renderModules(){
  const c = document.getElementById('modulesContainer');
  if(!c) return;
  c.innerHTML = '';
  Object.entries(state.modules).forEach(([key, m]) => {
    const el = document.createElement('div');
    el.className = 'module-card ' + (m.state === 'offline' ? 'offline' : m.state === 'degraded' ? 'degraded' : m.state === 'critical' ? 'critical' : '');
    el.innerHTML = `
      <div class="module-header">
        <div>
          <div class="module-title">${m.name}</div>
          <div class="module-sub">${m.sub}</div>
        </div>
        <span class="module-state state-${m.state}">${m.state.toUpperCase()}</span>
      </div>
      <div class="module-stats">
        <div class="module-stat">
          <div class="module-stat-label">${m.outputLabel}</div>
          <div class="module-stat-value">${m.output}</div>
        </div>
        <div class="module-stat">
          <div class="module-stat-label">${m.secondaryLabel}</div>
          <div class="module-stat-value small">${m.secondary}</div>
        </div>
        <div class="module-stat">
          <div class="module-stat-label">${m.tertiaryLabel}</div>
          <div class="module-stat-value small">${m.tertiary}</div>
        </div>
        <div class="module-stat">
          <div class="module-stat-label">${m.quaternaryLabel}</div>
          <div class="module-stat-value small">${m.quaternary}</div>
        </div>
      </div>
      <div class="throttle">
        <div class="throttle-label"><span>Нагрузка</span><span class="val" id="thr-val-${key}">${m.throttle}%</span></div>
        <input type="range" min="0" max="100" value="${m.throttle}" data-mod="${key}">
      </div>
      <div class="module-actions">
        <button class="btn primary" data-action="start" data-mod="${key}">Запустить</button>
        <button class="btn" data-action="diag" data-mod="${key}">Диагностика</button>
        <button class="btn danger" data-action="stop" data-mod="${key}">Стоп</button>
      </div>
    `;
    c.appendChild(el);
  });
  c.querySelectorAll('input[type=range]').forEach(r => {
    r.addEventListener('input', e => {
      const k = e.target.dataset.mod;
      state.modules[k].throttle = parseInt(e.target.value);
      document.getElementById(`thr-val-${k}`).textContent = e.target.value + '%';
    });
  });
  c.querySelectorAll('[data-action]').forEach(b => {
    b.addEventListener('click', () => moduleAction(b.dataset.mod, b.dataset.action));
  });
}

function moduleAction(key, action){
  const m = state.modules[key];
  if(action === 'start'){
    m.state = 'online';
    simEvent('resolve');
    renderModules();
  } else if(action === 'stop'){
    m.state = 'offline';
    m.throttle = 0;
    state.events.unshift({time:'сейчас', level:'warn', msg:`${m.name} остановлен оператором`, src:m.sub});
    renderOverviewEvents();
    renderModules();
  } else if(action === 'diag'){
    state.events.unshift({time:'сейчас', level:'info', msg:`Запущена диагностика · ${m.name}`, src:'Re-Core ML'});
    renderOverviewEvents();
  }
}

// ============================================================
// EMISSIONS TAB
// ============================================================
let emissionsMonthChart = null, emissionsSourceChart = null, emissionsTablesRendered = false;
function initEmissionsCharts(){
  if(!emissionsTablesRendered){
    const t = document.getElementById('airStationsTable');
    state.airStations.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.id}</td><td>${s.so2}</td><td>${s.nox}</td><td>${s.voc}</td><td>${s.pm}</td><td class="text-ok">OK</td>`;
      t.appendChild(tr);
    });
    const wt = document.getElementById('waterTable');
    state.waterStreams.forEach(s => {
      const tr = document.createElement('tr');
      tr.innerHTML = `<td>${s.name}</td><td>${s.flow}</td><td>${s.toc}</td><td>${s.oil}</td><td class="text-ok">OK</td>`;
      wt.appendChild(tr);
    });
    emissionsTablesRendered = true;
  }

  if(typeof Chart === 'undefined' || emissionsMonthChart) return;

  const days = Array.from({length:30}, (_, i) => `${i+1}`);
  const monthData = days.map((_, i) => 132 + Math.sin(i/4) * 6 + (Math.random() - 0.5) * 10);
  const target2033 = days.map(() => 50);

  emissionsMonthChart = new Chart(document.getElementById('emissionsMonthChart'), {
    type:'line',
    data:{
      labels:days,
      datasets:[
        {label:'Среднее т/час',data:monthData,borderColor:CHART_COLORS.accent,backgroundColor:'rgba(212,255,58,0.06)',borderWidth:2,pointRadius:0,tension:0.4,fill:true},
        {label:'Цель 2033',data:target2033,borderColor:CHART_COLORS.ok,borderDash:[3,3],borderWidth:1.2,pointRadius:0},
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      scales:{
        y:{beginAtZero:false,title:{display:true,text:'т CO₂/ч',color:CHART_COLORS.dim}},
        x:{title:{display:true,text:'День месяца',color:CHART_COLORS.dim}}
      },
      plugins:{legend:{labels:{usePointStyle:true,pointStyle:'rect'}}}
    }
  });

  emissionsSourceChart = new Chart(document.getElementById('emissionsSourceChart'), {
    type:'bar',
    data:{
      labels:['FCC стек','SMR стек','Печи','Факел','Прочее'],
      datasets:[{
        data:[82, 38, 14, 6, 2],
        backgroundColor:[CHART_COLORS.accent, CHART_COLORS.info, CHART_COLORS.warn, CHART_COLORS.danger, '#5a605a'],
        borderRadius:2,
      }]
    },
    options:{
      indexAxis:'y',
      responsive:true, maintainAspectRatio:false,
      scales:{
        x:{title:{display:true,text:'т CO₂/ч',color:CHART_COLORS.dim}},
      },
      plugins:{legend:{display:false}}
    }
  });
}

setInterval(() => {
  if(state.activeTab !== 'emissions') return;
  document.getElementById('em-co2').textContent = (3400 + Math.floor(Math.random() * 30)).toLocaleString('ru-RU');
  document.getElementById('em-so2').textContent = (0.016 + Math.random() * 0.005).toFixed(3);
  document.getElementById('em-nox').textContent = (0.030 + Math.random() * 0.005).toFixed(3);
  document.getElementById('em-voc').textContent = (0.048 + Math.random() * 0.008).toFixed(3);
}, 2000);

// ============================================================
// PUBLIC TAB
// ============================================================
let yoyChart = null;
function initPublicCharts(){
  const pins = document.getElementById('sensorPins');
  if(pins && !pins.children.length){
    const pinData = [
      {x:220,y:130,status:'ok',name:'Центр'},
      {x:300,y:100,status:'ok',name:'Сарайшык'},
      {x:180,y:180,status:'ok',name:'Привокз.'},
      {x:300,y:200,status:'ok',name:'Нурсат'},
      {x:260,y:80,status:'ok',name:'Жилгородок'},
      {x:500,y:110,status:'warn',name:'Балыкши'},
      {x:540,y:220,status:'ok',name:'Жумыскер-2'},
      {x:100,y:110,status:'ok',name:'Привокз.'},
      {x:600,y:180,status:'ok',name:'Нефтебаза'},
      {x:150,y:220,status:'ok',name:'Ак Жайык'},
      {x:650,y:90,status:'ok',name:'Алмагуль'},
      {x:400,y:80,status:'ok',name:'Атырау-2'},
      {x:700,y:140,status:'ok',name:'Восток'},
      {x:340,y:240,status:'ok',name:'Юг'},
    ];
    pinData.forEach(p => {
      const color = p.status === 'ok' ? 'var(--ok)' : p.status === 'warn' ? 'var(--warn)' : 'var(--danger)';
      pins.innerHTML += `
        <g>
          <circle cx="${p.x}" cy="${p.y}" r="4" fill="${color}"/>
          <circle cx="${p.x}" cy="${p.y}" r="8" fill="${color}" opacity="0.2">
            <animate attributeName="r" values="4;12;4" dur="2s" repeatCount="indefinite"/>
            <animate attributeName="opacity" values="0.4;0;0.4" dur="2s" repeatCount="indefinite"/>
          </circle>
        </g>
      `;
    });
  }

  if(typeof Chart === 'undefined' || yoyChart) return;
  yoyChart = new Chart(document.getElementById('yoyChart'), {
    type:'bar',
    data:{
      labels:['SO₂','NOx','PM2.5','VOC'],
      datasets:[
        {label:'2025',data:[100, 100, 100, 100],backgroundColor:'rgba(255,107,53,0.5)',borderRadius:2},
        {label:'Сейчас',data:[64, 54, 58, 62],backgroundColor:CHART_COLORS.accent,borderRadius:2},
      ]
    },
    options:{
      responsive:true, maintainAspectRatio:false,
      scales:{
        y:{max:120,title:{display:true,text:'% от 2025',color:CHART_COLORS.dim}},
        x:{grid:{display:false}}
      },
      plugins:{legend:{labels:{usePointStyle:true,pointStyle:'rect'}}}
    }
  });
}

setInterval(() => {
  if(state.activeTab !== 'public') return;
  document.getElementById('pub-so2').textContent = (0.016 + Math.random() * 0.004).toFixed(3) + ' мг/м³';
  document.getElementById('pub-nox').textContent = (0.030 + Math.random() * 0.005).toFixed(3) + ' мг/м³';
  document.getElementById('pub-pm').textContent = Math.floor(10 + Math.random() * 4) + ' мкг/м³';
  document.getElementById('pub-voc').textContent = (0.048 + Math.random() * 0.008).toFixed(3) + ' мг/м³';
  const aqi = 34 + Math.floor(Math.random() * 8);
  document.getElementById('aqiVal').textContent = aqi < 50 ? `Хороший · ${aqi}` : aqi < 100 ? `Умеренный · ${aqi}` : `Плохой · ${aqi}`;
  const dot = document.getElementById('aqiDot');
  dot.style.background = aqi < 50 ? 'var(--ok)' : aqi < 100 ? 'var(--warn)' : 'var(--danger)';
  dot.style.boxShadow = `0 0 20px ${aqi < 50 ? 'var(--ok)' : aqi < 100 ? 'var(--warn)' : 'var(--danger)'}`;
}, 3000);
