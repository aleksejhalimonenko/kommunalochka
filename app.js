const API_URL = 'https://script.google.com/macros/s/AKfycbyvQ_C9_34p-h5HituO5P-DGcs7ev0YBYQxh1ycEy4wyZLsvAHQQovt9MXuxonBD9dg/exec';
const PAY_URL = 'https://www.privat24.ua/send/lcbzl';
const tg = window.Telegram?.WebApp;
let state = null;
let currentPage = 'home';
function applyTheme() {
  const theme = localStorage.getItem('kommunalochka-theme') || 'auto';
  if (theme === 'auto') document.documentElement.removeAttribute('data-theme');
  else document.documentElement.dataset.theme = theme;
  return theme;
}
applyTheme();

const $ = (selector, root = document) => root.querySelector(selector);
const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];

function haptic(type = 'light') {
  try { tg?.HapticFeedback?.impactOccurred(type); } catch (_) {}
}
function notify(type) {
  try { tg?.HapticFeedback?.notificationOccurred(type); } catch (_) {}
}
function toast(text) {
  const el = $('#toast');
  el.textContent = text;
  el.classList.add('show');
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => el.classList.remove('show'), 2800);
}
function esc(value) {
  return String(value ?? '').replace(/[&<>"']/g, ch => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[ch]));
}
function fmt(value, digits = 0) {
  if (value === null || value === undefined || value === '' || !Number.isFinite(Number(value))) return '—';
  return Number(value).toLocaleString('ru-RU', {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}
function money(value) { return `${fmt(value, 2)} грн`; }

async function api(action, payload = {}) {
  if (!tg?.initData) throw new Error('Открой приложение из Telegram');
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, initData: tg.initData, payload })
  });
  if (!response.ok) throw new Error('Сервер временно недоступен');
  const result = await response.json();
  if (!result.ok) throw new Error(result.error?.message || 'Ошибка сервера');
  return result.data;
}

function go(page) {
  currentPage = page;
  $$('.page').forEach(el => el.classList.toggle('active', el.id === `page-${page}`));
  $$('.tab').forEach(el => el.classList.toggle('active', el.dataset.page === page));
  window.scrollTo({ top: 0, behavior: 'smooth' });
  haptic('light');
}

function meterCard(iconClass, symbol, label, value, unit, delta) {
  return `<article class="glass meter">
    <div class="icon ${iconClass}">${symbol}</div>
    <span>${label}</span><b>${fmt(value)} ${unit}</b>
    <em>+${fmt(delta)} за период</em>
  </article>`;
}


async function payFlow(total) {
  const amount = Number(total).toFixed(2).replace('.', ',');
  let copied = false;
  try { await navigator.clipboard.writeText(amount); copied = true; }
  catch (_) {
    try {
      const ta = document.createElement('textarea');
      ta.value = amount; ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      copied = document.execCommand('copy'); ta.remove();
    } catch (_) {}
  }
  haptic('medium');
  const message = copied
    ? 'Сума ' + amount + ' грн скопійована. Вставте її у Приват24 у поле суми.'
    : 'Сума до оплати: ' + amount + ' грн. Введіть її у Приват24.';
  const open = () => { if (tg?.openLink) tg.openLink(PAY_URL); else window.open(PAY_URL, '_blank'); };
  if (tg?.showPopup) {
    tg.showPopup({
      title: 'Оплата через Приват24',
      message,
      buttons: [
        { id: 'open', type: 'default', text: 'Відкрити Приват24' },
        { id: 'cancel', type: 'cancel', text: 'Скасувати' }
      ]
    }, (buttonId) => { if (buttonId === 'open') open(); });
  } else if (window.confirm(message)) {
    open();
  }
}

function renderHome() {
  const { latest, consumption, summary, tariffs } = state;
  const periodText = summary?.period || '';
  const rentPeriod = (periodText.match(/Оренда\s*\(([^)]+)\)/i) || [])[1] || '';
  const utilitiesPeriod = (periodText.match(/КП\s*\(([^)]+)\)/i) || [])[1] || '';
  $('#homeContent').innerHTML = `
    <h1>Всё по квартире — в одном месте</h1>
    <article class="glass hero">
      <small>К оплате по последней сводке</small>
      <div class="amount">${fmt(summary?.total, 2)} <span>грн</span></div>
      <div class="split">
        <div><span>Аренда${rentPeriod ? '<br>' + esc(rentPeriod) : ''}</span><b>${money(summary?.rent)}</b></div>
        <div><span>Коммуналка${utilitiesPeriod ? '<br>' + esc(utilitiesPeriod) : ''}</span><b>${money(summary?.utilities)}</b></div>
      </div>
      ${summary?.details?.length ? `<div class="details">${summary.details.map(item =>
        `<div><span>${esc(item.name)}</span><b>${money(item.value)}</b></div>`).join('')}</div>` : ''}
      ${Number.isFinite(Number(summary?.total)) ? `<button class="cta" id="payBtn">💳 Оплатити через Приват24<br>${money(summary.total)}</button>` : ''}
    </article>
    ${summary && summary.confidence && summary.confidence !== 'high' ? `<article class="glass notice"><div class="dot">!</div><div>
      <b>Сводку стоит проверить</b>
      <p>${esc((summary.warnings || []).join('. ') || 'Формат сводки распознан не полностью.')}</p>
    </div></article>` : ''}
    <div class="section-title"><h3>Потребление</h3><span>${esc(latest?.date || '')}</span></div>
    <div class="grid">
      ${meterCard('yellow', '⚡', 'Электричество Т1', latest?.t1, '', consumption?.t1)}
      ${meterCard('purple', '◐', 'Электричество Т2', latest?.t2, '', consumption?.t2)}
      ${meterCard('cyan', '●', 'Вода', latest?.water, 'м³', consumption?.water)}
      ${meterCard('orange', '◆', 'Газ', latest?.gas, 'м³', consumption?.gas)}
    </div>
    <button class="cta" data-go="add">Внести новые показания</button>
    ${tariffs?.stale ? `<article class="glass notice"><div class="dot">!</div><div>
      <b>Тарифы требуют обновления</b>
      <p>Последняя тарифная строка: ${esc(tariffs.date || 'дата не указана')}. Новый расчёт после внесения показаний будет предварительным, пока тарифы не обновят.</p>
    </div></article>` : ''}
  `;
  bindGoButtons();
  const payBtn = $('#payBtn');
  if (payBtn) payBtn.addEventListener('click', () => payFlow(summary.total));
}

function field(name, label, previous, unit, color, icon) {
  return `<div class="field">
    <div class="icon ${color}">${icon}</div>
    <div class="field-name"><b>${label}</b><div class="delta">было ${fmt(previous)}</div></div>
    <div class="input-wrap">
      <input inputmode="decimal" autocomplete="off" name="${name}" data-prev="${previous}" placeholder="${previous}">
      <span class="unit">${unit}</span>
    </div>
  </div>`;
}

function renderAdd() {
  const latest = state.latest;
  $('#addContent').innerHTML = `
    <h2 class="add-title">Внести показания</h2>
    <form id="readingsForm" class="glass form">
      ${field('t1', 'Т1', latest.t1, 'кВт·ч', 'yellow', '⚡')}
      ${field('t2', 'Т2', latest.t2, 'кВт·ч', 'purple', '◐')}
      ${field('water', 'Вода', latest.water, 'м³', 'cyan', '●')}
      ${field('gas', 'Газ', latest.gas, 'м³', 'orange', '◆')}
    </form>
    <button class="cta" id="saveBtn">Проверить и сохранить</button>
    <div class="add-note">✓ Сначала проверка, потом запись</div>`;

  $$('input[data-prev]').forEach(input => {
    const delta = input.closest('.field').querySelector('.delta');
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^0-9.,]/g, '');
      const value = Number(input.value.replace(',', '.'));
      const prev = Number(input.dataset.prev);
      if (!input.value || !Number.isFinite(value)) {
        delta.textContent = 'было ' + fmt(prev);
        delta.className = 'delta';
      } else if (value < prev) {
        delta.textContent = `⚠️ меньше на ${fmt(prev - value)}`;
        delta.className = 'delta bad';
      } else {
        delta.textContent = `✓ +${fmt(value - prev)} за период`;
        delta.className = 'delta good';
      }
    });
  });
  $('#saveBtn').addEventListener('click', confirmAndSave);
}

async function confirmAndSave() {
  const inputs = $$('input[data-prev]');
  const values = {};
  for (const input of inputs) {
    const value = Number(input.value.replace(',', '.'));
    if (!input.value || !Number.isFinite(value) || value < Number(input.dataset.prev)) {
      input.focus();
      haptic('heavy');
      toast('Проверь все четыре показания');
      return;
    }
    values[input.name] = value;
  }

  const latest = state.latest;
  const text = [
    `Т1: ${fmt(values.t1)} (+${fmt(values.t1 - latest.t1)})`,
    `Т2: ${fmt(values.t2)} (+${fmt(values.t2 - latest.t2)})`,
    `Вода: ${fmt(values.water)} (+${fmt(values.water - latest.water)})`,
    `Газ: ${fmt(values.gas)} (+${fmt(values.gas - latest.gas)})`,
    '',
    'Сохранить эти показания?'
  ].join('\n');

  const confirmed = tg?.showConfirm
    ? await new Promise(resolve => tg.showConfirm(text, resolve))
    : window.confirm(text);
  if (!confirmed) return;

  const button = $('#saveBtn');
  button.disabled = true;
  button.textContent = 'Сохраняю…';
  try {
    const result = await api('submitReadings', values);
    notify('success');
    toast(result.duplicate ? 'Эти показания уже были сохранены' : 'Показания сохранены');
    state = await api('bootstrap');
    renderAll();
    go('home');
  } catch (error) {
    notify('error');
    toast(error.message);
  } finally {
    button.disabled = false;
    button.textContent = 'Проверить и сохранить';
  }
}

let chartField = 't1';
const CHART_FIELDS = [
  { key: 't1', label: '⚡ Т1', unit: 'кВт·ч', cls: 'bar-yellow' },
  { key: 't2', label: '◐ Т2', unit: 'кВт·ч', cls: 'bar-purple' },
  { key: 'water', label: '● Вода', unit: 'м³', cls: 'bar-cyan' },
  { key: 'gas', label: '◆ Газ', unit: 'м³', cls: 'bar-orange' }
];
const MONTHS_SHORT = ['янв','фев','мар','апр','май','июн','июл','авг','сен','окт','ноя','дек'];

function chartHtml() {
  const rows = state.history.slice().reverse();
  const points = [];
  for (let i = 1; i < rows.length; i++) {
    const m = String(rows[i].date).match(/^(\d{2})\.(\d{2})\.(\d{4})/);
    points.push({
      month: m ? MONTHS_SHORT[Number(m[2]) - 1] : '',
      year: m ? m[3] : '',
      t1: rows[i].t1 - rows[i - 1].t1,
      t2: rows[i].t2 - rows[i - 1].t2,
      water: rows[i].water - rows[i - 1].water,
      gas: rows[i].gas - rows[i - 1].gas
    });
  }
  const last = points.slice(-12);
  if (!last.length) return '';
  const field = CHART_FIELDS.find(f => f.key === chartField);
  const max = Math.max(...last.map(pt => Math.max(0, pt[chartField])), 1);
  const bars = last.map((pt, i) => {
    const val = Math.max(0, pt[chartField]);
    const h = Math.max(3, Math.round(val / max * 118));
    return `<div class="bar-col" data-bar="${i}">
      <div class="bar ${field.cls}${i === last.length - 1 ? ' last' : ''}" style="height:${h}px"></div>
      <div class="bar-month">${esc(pt.month)}</div>
    </div>`;
  }).join('');
  const lp = last[last.length - 1];
  return `<article class="glass chart-card">
    <div class="seg">${CHART_FIELDS.map(f =>
      `<button class="seg-btn${f.key === chartField ? ' active' : ''}" data-chart="${f.key}">${f.label}</button>`).join('')}
    </div>
    <div class="chart">${bars}</div>
    <div class="chart-cap" id="chartCap"><b>${esc(lp.month)} ${esc(lp.year)}</b>: ${fmt(Math.max(0, lp[chartField]))} ${field.unit} · нажми столбик</div>
  </article>`;
}

function bindChart() {
  $$('[data-chart]').forEach(btn => btn.addEventListener('click', () => {
    chartField = btn.dataset.chart;
    haptic('light');
    renderHistory();
  }));
  const rows = state.history.slice().reverse();
  const points = [];
  for (let i = 1; i < rows.length; i++) {
    const m = String(rows[i].date).match(/^(\d{2})\.(\d{2})\.(\d{4})/);
    points.push({ month: m ? MONTHS_SHORT[Number(m[2]) - 1] : '', year: m ? m[3] : '', value: rows[i][chartField] - rows[i - 1][chartField] });
  }
  const last = points.slice(-12);
  const field = CHART_FIELDS.find(f => f.key === chartField);
  $$('[data-bar]').forEach(el => el.addEventListener('click', () => {
    const pt = last[Number(el.dataset.bar)];
    if (!pt) return;
    haptic('light');
    $('#chartCap').innerHTML = `<b>${esc(pt.month)} ${esc(pt.year)}</b>: ${fmt(Math.max(0, pt.value))} ${field.unit}`;
  }));
}

function renderHistory() {
  const isOwner = state.role === 'owner';
  $('#historyContent').innerHTML = `
    <h2 class="add-title">История</h2>
    ${chartHtml()}
    ${state.history.map((row, index) => {
      const prev = state.history[index + 1];
      const delta = prev ? `+${fmt(row.t1 - prev.t1)} / +${fmt(row.t2 - prev.t2)} / +${fmt(row.water - prev.water)} / +${fmt(row.gas - prev.gas)}` : '';
      const card = `<article class="glass history-card">
        <div class="history-head"><div><b>${esc(row.date)}</b><br><span>${esc(cleanUser(row.user))}</span></div>
        ${delta ? `<span class="pill">${delta}</span>` : ''}</div>
        <div class="chips">
          <div class="chip"><span>Т1</span><b>${fmt(row.t1)}</b></div>
          <div class="chip"><span>Т2</span><b>${fmt(row.t2)}</b></div>
          <div class="chip"><span>Вода</span><b>${fmt(row.water)}</b></div>
          <div class="chip"><span>Газ</span><b>${fmt(row.gas)}</b></div>
        </div>
      </article>`;
      if (!isOwner) return card;
      return `<div class="swipe-wrap">
        <button class="swipe-delete" data-delete-index="${index}" aria-label="Удалить запись">Удалить</button>
        <div class="swipe-card">${card}</div>
      </div>`;
    }).join('')}
    <button class="cta" data-go="add">Добавить запись</button>`;
  bindGoButtons();
  bindChart();
  if (isOwner) bindHistorySwipe();
}

function bindHistorySwipe() {
  $$('.swipe-wrap').forEach(wrap => {
    const card = $('.swipe-card', wrap);
    let startX = 0;
    let startY = 0;
    let currentX = 0;
    let dragging = false;

    card.addEventListener('touchstart', event => {
      const touch = event.touches[0];
      startX = touch.clientX;
      startY = touch.clientY;
      currentX = card.classList.contains('open') ? -92 : 0;
      dragging = false;
      card.style.transition = 'none';
    }, { passive: true });

    card.addEventListener('touchmove', event => {
      const touch = event.touches[0];
      const dx = touch.clientX - startX;
      const dy = touch.clientY - startY;
      if (!dragging && Math.abs(dx) > 12 && Math.abs(dx) > Math.abs(dy)) dragging = true;
      if (!dragging) return;
      const x = Math.max(-92, Math.min(0, currentX + dx));
      card.style.transform = `translateX(${x}px)`;
    }, { passive: true });

    card.addEventListener('touchend', () => {
      card.style.transition = '';
      const matrix = new DOMMatrixReadOnly(getComputedStyle(card).transform);
      const open = matrix.m41 < -46;
      card.classList.toggle('open', open);
      card.style.transform = '';
      if (open) haptic('light');
    });
  });

  $$('[data-delete-index]').forEach(button => {
    button.onclick = async () => {
      const row = state.history[Number(button.dataset.deleteIndex)];
      if (!row) return;
      const confirmed = await confirmAction(
        `Удалить запись за ${row.date}? Т1 ${fmt(row.t1)}, Т2 ${fmt(row.t2)}, вода ${fmt(row.water)}, газ ${fmt(row.gas)}.`
      );
      if (!confirmed) return;
      button.disabled = true;
      button.textContent = '…';
      try {
        state = await api('deleteReading', {
          row: row.row,
          date: row.date,
          t1: row.t1,
          t2: row.t2,
          water: row.water,
          gas: row.gas
        });
        renderAll();
        go('history');
        toast('Запись удалена');
        notify('success');
      } catch (error) {
        button.disabled = false;
        button.textContent = 'Удалить';
        toast(error.message || 'Не удалось удалить запись');
        notify('error');
      }
    };
  });
}

function confirmAction(message) {
  return new Promise(resolve => {
    if (tg?.showConfirm) tg.showConfirm(message, resolve);
    else resolve(window.confirm(message));
  });
}

function cleanUser(user) {
  return String(user || '').replace(/\s*\(ID:\s*\d+\)\s*/g, '') || 'Запись в таблице';
}

function renderTariffs() {
  const tariffs = state.tariffs;
  const rename = { 'Т1': 'Электричество Т1', 'Т2': 'Электричество Т2', 'Газ': 'Газ (1 куб. м)', 'Газ(доставка)': 'Газ (доставка)' };
  $('#tariffsContent').innerHTML = `
    <h2 class="add-title">Тарифы</h2>
    ${tariffs.stale ? `<article class="glass notice tariff-notice"><div class="dot">!</div><div>
      <b>Данные устарели</b> <span>· строка от ${esc(tariffs.date || 'не найдена')}, значения для справки</span>
    </div></article>` : `<p class="lead">Строка тарифов от ${esc(tariffs.date || 'не найдена')}.</p>`}
    <div class="glass list tariff-list">
      ${tariffs.items.map(item => `<div class="row">
        <span class="tariff-name">${esc(rename[item.name] || item.name)}</span>
        <span class="value">${fmt(item.value, item.value < 10 && item.value % 1 ? 5 : 2)} <span class="unit">грн</span></span>
      </div>`).join('')}
    </div>`;
}


function accessRowsHtml() {
  const access = state.settings?.access || { tenants: [], groups: [], tenantLabels: {}, groupLabels: {}, mutedGroups: [] };
  const row = (id, kind) => {
    const label = (kind === 'tenant' ? access.tenantLabels : access.groupLabels)?.[id];
    const muted = kind === 'group' && (access.mutedGroups || []).includes(id);
    return `<div class="row"><div class="grow"><b>${esc(label || id)}</b>${label ? `<span>${esc(id)}</span>` : ''}${muted ? '<span>бот отключён в этой группе</span>' : ''}</div><div class="access-actions">${kind === 'group' ? `<button class="mini-btn" data-group-mute="${esc(id)}">${muted ? 'Вкл' : 'Откл'}</button>` : ''}<button class="mini-btn" data-access-remove="${kind}:${esc(id)}">Убрать</button></div></div>`;
  };
  const list = (items, kind) => items.length
    ? items.map(id => row(id, kind)).join('')
    : '<div class="row"><div class="grow"><span>Пока пусто</span></div></div>';
  return `
    <div class="row"><div class="grow"><b>👥 Арендаторы</b><span>Доступ к приложению и фото-показаниям по Telegram ID</span></div></div>
    ${list(access.tenants, 'tenant')}
    <div class="row"><input class="access-input" id="newTenantId" inputmode="numeric" placeholder="ID арендатора"><input class="access-input" id="newTenantLabel" placeholder="Имя"><button class="mini-btn" id="addTenant">Добавить</button></div>
    <div class="row"><div class="grow"><b>💬 Группы</b><span>Куда бот шлёт уведомления и где работает приложение</span></div></div>
    ${list(access.groups, 'group')}
    <div class="row"><input class="access-input" id="newGroupId" inputmode="numeric" placeholder="ID группы"><input class="access-input" id="newGroupLabel" placeholder="Название"><button class="mini-btn" id="addGroup">Добавить</button></div>`;
}

async function accessAction(action, payload) {
  const result = await api(action, payload);
  state.settings = { ...(state.settings || {}), access: result.access };
  renderMore();
  notify('success');
}


function adminRowsHtml() {
  const st = state.settings || {};
  const reminder = st.reminder || { enabled: true, day: 28 };
  const status = st.status || {};
  const tv = st.tariffValues || {};
  const tariffFields = [
    ['t1','Электричество Т1, грн/кВт·ч'],['t2','Электричество Т2, грн/кВт·ч'],
    ['waterSupply','Вода, грн/м³'],['waterDrain','Канализация, грн/м³'],
    ['waterSub','Абонплата вода, грн'],['drainSub','Абонплата канализация, грн'],
    ['gas','Газ, грн/м³'],['gasDelivery','Доставка газа, грн'],
    ['rentService','Квартплата, грн'],['garbage','Вывоз мусора, грн'],
    ['heating','Тепло, грн'],['maintenance','Техобслуживание, грн']
  ];
  return `
    <div class="row"><div class="grow"><b>💧 Напоминание о показаниях</b><span>Бот напоминает в группу, если показаний нет</span></div><button class="mini-btn" id="reminderToggle">${reminder.enabled === false ? 'Выкл' : 'Вкл'}</button></div>
    <div class="row"><div class="grow"><b>День напоминания</b><span>25–31 число, повтор в последний день месяца</span></div><input class="access-input" id="reminderDay" inputmode="numeric" style="max-width:70px" value="${esc(reminder.day ?? 28)}"><button class="mini-btn" id="reminderDaySave">OK</button></div>
    <div class="row"><div class="grow"><b>🏠 Аренда, грн</b><span>Подставляется при записи показаний</span></div><input class="access-input" id="rentAmount" inputmode="decimal" style="max-width:110px" value="${esc(st.rentAmount ?? '')}" placeholder="2300"><button class="mini-btn" id="rentSave">OK</button></div>
    <div class="row"><div class="grow"><b>📊 Статус</b><span>Последнее письмо об отключении: ${esc(status.lastOutageEmail || '—')}<br>Последние показания: ${esc(status.lastReadingsDate || '—')}</span></div></div>
    <div class="row"><div class="grow"><b>🧾 Тарифы</b><span>Сохранятся новой строкой в таблицу с сегодняшней датой</span></div></div>
    ${tariffFields.map(([key,name]) => `<div class="row"><div class="grow"><span>${name}</span></div><input class="access-input" data-tariff="${key}" inputmode="decimal" style="max-width:110px" value="${esc(tv[key] ?? '')}"></div>`).join('')}
    <div class="row"><button class="mini-btn" id="tariffsSave" style="flex:1">Сохранить тарифы</button></div>
    <div class="row"><div class="grow"><b>🧹 Фото-лог</b><span>Удалить записи распознавания старше 30 дней</span></div><button class="mini-btn" id="photoLogClean">Очистить</button></div>
    <div class="row"><div class="grow"><b>🗂 Кэш приложения</b><span>Сбросить сохранённые данные на этом телефоне и загрузить заново</span></div><button class="mini-btn" id="cacheClean">Очистить</button></div>
    <div class="row"><div class="grow"><b>🗂 Кэш у всех</b><span>Сбросить кэш у всех пользователей при следующем открытии приложения</span></div><button class="mini-btn" id="cacheCleanAll">Очистить всем</button></div>`;
}


function tenantRowsHtml() {
  const total = state.summary?.total;
  return `
    <div class="row"><div class="grow"><b>📷 Як подати покази фото</b><span>Надішліть 4 фото лічильників у групу: Т1, Т2, воду та газ. Порядок не важливий. Для електрики: фото екрана Т1, кнопка «Перегляд» на лічильнику, фото Т2. Бот покаже сводку — натисніть «Підтвердити».</span></div></div>
    <div class="row"><div class="grow"><b>🗓 Коли подавати</b><span>З 28 числа до кінця місяця. Бот нагадає, якщо показів ще немає.</span></div></div>
    ${Number.isFinite(total) ? `<div class="row"><div class="grow"><b>💳 Оплата</b><span>Сума до оплати: ${fmt(total, 2)} грн. Сума скопіюється, вставте її у Приват24.</span></div><button class="mini-btn" id="tenantPay">Приват24</button></div>` : ''}
    <div class="row"><div class="grow"><b>❓ Питання</b><span>Напишіть власнику у Telegram</span></div><button class="mini-btn" id="tenantAsk">Написати</button></div>`;
}

function renderMore() {
  const isOwner = state.role === 'owner';
  $('#moreContent').innerHTML = `
    <div class="eyebrow">Ещё</div><h2>Настройки</h2>
    <p class="lead">Доступ проверяется на сервере по Telegram-аккаунту.</p>
    <div class="glass list">
      <div class="row"><div class="grow"><b>${esc(state.user?.firstName || 'Твой доступ')}${state.user?.username ? ' @' + esc(state.user.username) : ''}</b><span>${isOwner ? 'Владелец: полный доступ, настройки и управление доступом' : 'Арендатор: сводка, история, тарифы и показания'}</span></div><span class="pill">${isOwner ? 'owner' : 'tenant'}</span></div>
      <div class="row"><div class="grow"><b>Сводка для отправки</b><span>Текст последней сводки</span></div><button class="mini-btn" id="copySummary">Копировать</button></div>
      ${isOwner ? `<div class="row"><div class="grow"><b>⚡ Сповіщення про відключення світла</b><span>Письма Сумиобленерго бот шлёт в группу каждый час проверки</span></div><button class="mini-btn" id="powerOutageToggle">${state.settings?.powerOutageNotify === false ? 'Выкл' : 'Вкл'}</button></div>` : ''}
      ${isOwner ? `<div class="row"><div class="grow"><b>📷 Розпізнавання показів з фото</b><span>Бот читає фото лічильників у групі</span></div><button class="mini-btn" id="photoReadingsToggle">${state.settings?.photoReadingsEnabled === false ? 'Выкл' : 'Вкл'}</button></div>` : ''}
      ${isOwner ? accessRowsHtml() : ''}
      ${isOwner ? adminRowsHtml() : tenantRowsHtml()}
      <div class="row"><div class="grow"><b>Тема</b><span>Только на этом телефоне</span></div><button class="mini-btn" id="themeToggle">${({auto:'Авто',light:'Светлая',dark:'Тёмная'})[localStorage.getItem('kommunalochka-theme') || 'auto']}</button></div>
    </div>`;
  $('#powerOutageToggle')?.addEventListener('click', async (event) => {
    const btn = event.currentTarget;
    const next = state.settings?.powerOutageNotify === false;
    btn.disabled = true;
    try {
      const result = await api('setPowerOutageNotify', { enabled: next });
      state.settings = { ...(state.settings || {}), powerOutageNotify: result.powerOutageNotify };
      btn.textContent = result.powerOutageNotify ? 'Вкл' : 'Выкл';
      toast(result.powerOutageNotify ? 'Сповіщення про відключення увімкнено' : 'Сповіщення про відключення вимкнено');
      notify('success');
    } catch (error) {
      toast(error.message || 'Не удалось сохранить настройку');
    } finally {
      btn.disabled = false;
    }
  });
  $('#photoReadingsToggle')?.addEventListener('click', async (event) => {
    const btn = event.currentTarget;
    const next = state.settings?.photoReadingsEnabled === false;
    btn.disabled = true;
    try {
      const result = await api('setPhotoReadingsEnabled', { enabled: next });
      state.settings = { ...(state.settings || {}), photoReadingsEnabled: result.photoReadingsEnabled };
      btn.textContent = result.photoReadingsEnabled ? 'Вкл' : 'Выкл';
      toast(result.photoReadingsEnabled ? 'Розпізнавання з фото увімкнено' : 'Розпізнавання з фото вимкнено');
      notify('success');
    } catch (error) {
      toast(error.message || 'Не удалось сохранить настройку');
    } finally {
      btn.disabled = false;
    }
  });

  $('#addTenant')?.addEventListener('click', async () => {
    const id = $('#newTenantId').value.trim();
    if (!id) return;
    try { await accessAction('addTenantId', { id, label: $('#newTenantLabel').value.trim() }); toast('Арендатор добавлен'); }
    catch (error) { toast(error.message || 'Не удалось добавить'); }
  });
  $('#addGroup')?.addEventListener('click', async () => {
    const id = $('#newGroupId').value.trim();
    if (!id) return;
    try { await accessAction('addGroupId', { id, label: $('#newGroupLabel').value.trim() }); toast('Группа добавлена'); }
    catch (error) { toast(error.message || 'Не удалось добавить'); }
  });
  $$('[data-access-remove]').forEach(btn => btn.addEventListener('click', async () => {
    const [kind, id] = btn.dataset.accessRemove.split(':');
    try {
      await accessAction(kind === 'tenant' ? 'removeTenantId' : 'removeGroupId', { id });
      toast('Убрано');
    } catch (error) { toast(error.message || 'Не удалось убрать'); }
  }));
  $$('[data-group-mute]').forEach(btn => btn.addEventListener('click', async () => {
    const id = btn.dataset.groupMute;
    const muted = !(state.settings?.access?.mutedGroups || []).includes(id);
    try { await accessAction('setGroupMuted', { id, muted }); toast(muted ? 'Бот отключён в группе' : 'Бот включён в группе'); }
    catch (error) { toast(error.message || 'Не удалось'); }
  }));
  $('#themeToggle')?.addEventListener('click', (event) => {
    const order = ['auto', 'light', 'dark'];
    const next = order[(order.indexOf(localStorage.getItem('kommunalochka-theme') || 'auto') + 1) % 3];
    localStorage.setItem('kommunalochka-theme', next);
    applyTheme();
    event.currentTarget.textContent = ({auto:'Авто',light:'Светлая',dark:'Тёмная'})[next];
    notify('success');
  });

  $('#reminderToggle')?.addEventListener('click', async () => {
    const cur = state.settings?.reminder || { enabled: true, day: 28 };
    try {
      const r = await api('setReadingsReminder', { enabled: cur.enabled === false, day: cur.day ?? 28 });
      state.settings = { ...(state.settings || {}), reminder: r.reminder };
      renderMore(); toast('Сохранено'); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });
  $('#reminderDaySave')?.addEventListener('click', async () => {
    const cur = state.settings?.reminder || { enabled: true, day: 28 };
    const day = Number($('#reminderDay').value);
    try {
      const r = await api('setReadingsReminder', { enabled: cur.enabled !== false, day });
      state.settings = { ...(state.settings || {}), reminder: r.reminder };
      renderMore(); toast('День напоминания сохранён'); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });
  $('#rentSave')?.addEventListener('click', async () => {
    const amount = Number(String($('#rentAmount').value).replace(',', '.'));
    try {
      const r = await api('setRentAmount', { amount });
      state.settings = { ...(state.settings || {}), rentAmount: r.rentAmount };
      toast('Аренда сохранена'); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });
  $('#tariffsSave')?.addEventListener('click', async () => {
    const tariffs = {};
    $$('[data-tariff]').forEach(inp => { tariffs[inp.dataset.tariff] = Number(String(inp.value).replace(',', '.')); });
    try {
      const r = await api('setTariffs', { tariffs });
      if (r.tariffValues) state.settings = { ...(state.settings || {}), tariffValues: r.tariffValues };
      toast('Тарифы сохранены'); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });

  $('#tenantPay')?.addEventListener('click', () => payFlow(state.summary?.total));
  $('#tenantAsk')?.addEventListener('click', () => {
    const url = 'https://t.me/KommunalochkaforKievska29_bot';
    if (tg?.openTelegramLink) tg.openTelegramLink(url); else window.open(url, '_blank');
  });

  $('#photoLogClean')?.addEventListener('click', async () => {
    try {
      const r = await api('cleanPhotoLog', {});
      toast('Удалено записей: ' + (r.removed ?? 0)); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });

  $('#cacheClean')?.addEventListener('click', () => {
    try { localStorage.removeItem('kommunalochka-cache'); } catch (_) {}
    toast('Кэш очищен, перезагружаю');
    notify('success');
    setTimeout(() => location.reload(), 600);
  });

  $('#cacheCleanAll')?.addEventListener('click', async () => {
    try {
      await api('bumpCacheVersion', {});
      try { localStorage.removeItem('kommunalochka-cache'); } catch (_) {}
      toast('Кэш у всех будет сброшен'); notify('success');
    } catch (e) { toast(e.message || 'Не удалось'); }
  });
  $('#copySummary')?.addEventListener('click', async () => {
    const text = state.summary?.text || '';
    try {
      await navigator.clipboard.writeText(text);
      toast('Сводка скопирована');
      notify('success');
    } catch (_) {
      tg?.showAlert?.(text || 'Сводка пока недоступна');
    }
  });
}

function bindGoButtons() {
  $$('[data-go]').forEach(button => {
    button.onclick = () => go(button.dataset.go);
  });
}

function renderAll() {
  renderHome();
  renderAdd();
  renderHistory();
  renderTariffs();
  renderMore();
  go(currentPage);
}

function showError(error) {
  $('#loading').innerHTML = `<div class="glass error-card">
    <div class="error-icon">!</div>
    <h2>Не удалось открыть</h2>
    <p>${esc(error.message || error)}</p>
    <button class="cta" onclick="location.reload()">Попробовать ещё раз</button>
  </div>`;
}

async function init() {
  if (tg) {
    tg.ready();
    tg.expand();
    try {
      tg.setHeaderColor('bg_color');
      tg.setBackgroundColor('bg_color');
    } catch (_) {}
  }
  $$('.tab').forEach(button => button.addEventListener('click', () => go(button.dataset.page)));
  $('#refreshBtn')?.addEventListener('click', async () => {
    const btn = $('#refreshBtn');
    if (btn.classList.contains('spinning')) return;
    btn.classList.add('spinning');
    haptic('light');
    try {
      state = await api('bootstrap');
      try { localStorage.setItem('kommunalochka-cache', JSON.stringify(state)); } catch (_) {}
      renderAll();
      toast('Обновлено');
      notify('success');
    } catch (_) {
      toast('Не удалось обновить');
      notify('error');
    } finally {
      btn.classList.remove('spinning');
    }
  });
  if (new Date().getDate() >= 28) $('.tab-add')?.classList.add('due');
  const showApp = () => {
    $('#loading')?.remove();
    $('#app').hidden = false;
    $('#tabbar').hidden = false;
    renderAll();
  };
  let cached = null;
  try { cached = JSON.parse(localStorage.getItem('kommunalochka-cache') || 'null'); } catch (_) {}
  if (cached && cached.role) {
    state = cached;
    showApp();
  }
  try {
    const fresh = await api('bootstrap');
    const seenVersion = Number(localStorage.getItem('kommunalochka-cache-version') || 0);
    if (fresh.cacheVersion && fresh.cacheVersion !== seenVersion) {
      try { localStorage.removeItem('kommunalochka-cache'); } catch (_) {}
      try { localStorage.setItem('kommunalochka-cache-version', String(fresh.cacheVersion)); } catch (_) {}
    }
    state = fresh;
    try { localStorage.setItem('kommunalochka-cache', JSON.stringify(state)); } catch (_) {}
    showApp();
  } catch (error) {
    if (!cached) showError(error);
  }
}

init();
