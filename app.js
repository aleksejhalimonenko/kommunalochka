const API_URL = 'https://script.google.com/macros/s/AKfycbyvQ_C9_34p-h5HituO5P-DGcs7ev0YBYQxh1ycEy4wyZLsvAHQQovt9MXuxonBD9dg/exec';
const tg = window.Telegram?.WebApp;
let state = null;
let currentPage = 'home';

const I18N = {
  uk: {
    locale: 'uk-UA', currency: 'грн', loading: 'Завантажую дані квартири…', done: 'Готово',
    brand: 'Комуналочка', address: 'Київська, 29 · кв. 27',
    navHome: 'Головна', navAdd: 'Внести', navHistory: 'Історія', navTariffs: 'Тарифи', navMore: 'Ще',
    openTelegram: 'Відкрий застосунок із Telegram', serverUnavailable: 'Сервер тимчасово недоступний', serverError: 'Помилка сервера',
    perPeriod: 'за період', latestSummary: 'Останній підсумок', homeTitle: 'Усе про квартиру —<br>в одному місці',
    readingsHistoryTariffs: 'Показники, історія та тарифи', toPay: 'До сплати за останнім підсумком',
    rentUtilitiesNote: 'Оренда та комунальні послуги з останнього сформованого підсумку.',
    rent: 'Оренда', utilities: 'Комунальні', checkSummary: 'Підсумок варто перевірити',
    summaryNotFullyParsed: 'Формат підсумку розпізнано не повністю.', consumption: 'Споживання',
    electricityT1: 'Електрика Т1', electricityT2: 'Електрика Т2', water: t('water'), gas: t('gas'),
    addNewReadings: 'Внести нові показники', tariffsNeedUpdate: 'Тарифи потребують оновлення',
    lastTariffRow: 'Останній тарифний рядок', dateNotSpecified: 'дату не вказано',
    tariffStaleNote: 'Новий розрахунок після внесення показників буде попереднім, доки тарифи не оновлять.',
    was: 'було', enterCurrent: 'Введи поточне значення', newReadings: 'Нові показники', addReadings: 'Внести показники',
    addLead: 'Застосунок одразу покаже споживання і не дасть випадково ввести значення менше за попереднє.',
    kwh: 'кВт·год', checkAndSave: 'Перевірити та зберегти', checkFirst: 'Спочатку перевірка, потім запис',
    checkFirstNote: 'Перед збереженням покажемо споживання за період і попросимо підтвердження.',
    lessThanPrevious: 'Менше за попереднє на {value} — перевір цифру', periodConsumption: 'Споживання за період: +{value}',
    checkAll: 'Перевір усі чотири показники', saveThese: 'Зберегти ці показники?', saving: 'Зберігаю…',
    alreadySaved: 'Ці показники вже було збережено', readingsSaved: 'Показники збережено',
    archive: 'Архів', history: 'Історія', historyLead: 'Показники з таблиці, останні записи зверху.',
    swipeDeleteHint: 'Свайп ліворуч — видалити запис.', delete: 'Видалити', deleteRecord: 'Видалити запис',
    addRecord: 'Додати запис', deleteConfirm: 'Видалити запис за {date}? Т1 {t1}, Т2 {t2}, вода {water}, газ {gas}.',
    recordDeleted: 'Запис видалено', deleteFailed: 'Не вдалося видалити запис', sheetRecord: 'Запис у таблиці',
    calculation: 'Розрахунок', tariffs: 'Тарифи', lastTariffFromSheet: 'Останній рядок тарифів із таблиці',
    notFound: 'не знайдено', dataOutdated: 'Дані застаріли',
    tariffOutdatedNote: 'Значення нижче показано для довідки. Точний новий розрахунок увімкнемо після оновлення тарифів.',
    tariffFromSheet: 'тариф із таблиці', more: 'Ще', settings: 'Налаштування',
    accessNote: 'Доступ перевіряється на сервері за Telegram-акаунтом.', language: 'Мова',
    languageNote: 'Мова інтерфейсу застосунку', yourAccess: 'Твій доступ',
    ownerAccess: 'Власник: повний доступ', tenantAccess: 'Орендар: підсумок, історія, тарифи та показники',
    group: 'Група', groupNote: 'Кнопка запуску доступна в дозволеній групі, дані — лише власнику та орендарям',
    summaryToSend: 'Підсумок для надсилання', latestSummaryText: 'Текст останнього підсумку', copy: 'Копіювати',
    balance: 'Баланс', balanceNote: 'У Mini App не показуємо; службова функція залишається лише власнику в боті',
    theme: 'Тема', themeNote: 'Автоматично, як у Telegram та iOS', auto: 'авто',
    summaryCopied: 'Підсумок скопійовано', summaryUnavailable: 'Підсумок поки недоступний',
    couldNotOpen: 'Не вдалося відкрити', tryAgain: 'Спробувати ще раз'
  },
  ru: {
    locale: 'ru-RU', currency: 'грн', loading: 'Загружаю данные квартиры…', done: 'Готово',
    brand: 'Коммуналочка', address: 'Киевская, 29 · кв. 27',
    navHome: 'Главная', navAdd: 'Внести', navHistory: 'История', navTariffs: 'Тарифы', navMore: 'Ещё',
    openTelegram: 'Открой приложение из Telegram', serverUnavailable: 'Сервер временно недоступен', serverError: 'Ошибка сервера',
    perPeriod: 'за период', latestSummary: 'Последняя сводка', homeTitle: 'Всё по квартире —<br>в одном месте',
    readingsHistoryTariffs: 'Показания, история и тарифы', toPay: 'К оплате по последней сводке',
    rentUtilitiesNote: 'Аренда и коммунальные услуги из последней сформированной сводки.',
    rent: 'Аренда', utilities: 'Коммуналка', checkSummary: 'Сводку стоит проверить',
    summaryNotFullyParsed: 'Формат сводки распознан не полностью.', consumption: 'Потребление',
    electricityT1: t('electricityT1'), electricityT2: t('electricityT2'), water: t('water'), gas: t('gas'),
    addNewReadings: 'Внести новые показания', tariffsNeedUpdate: 'Тарифы требуют обновления',
    lastTariffRow: 'Последняя тарифная строка', dateNotSpecified: 'дата не указана',
    tariffStaleNote: 'Новый расчёт после внесения показаний будет предварительным, пока тарифы не обновят.',
    was: 'было', enterCurrent: 'Введите текущее значение', newReadings: 'Новые показания', addReadings: 'Внести показания',
    addLead: 'Приложение сразу покажет потребление и не даст случайно ввести значение меньше предыдущего.',
    kwh: t('kwh'), checkAndSave: 'Проверить и сохранить', checkFirst: 'Сначала проверка, потом запись',
    checkFirstNote: 'Перед сохранением покажем потребление за период и попросим подтверждение.',
    lessThanPrevious: 'Меньше предыдущего на {value} — проверь цифру', periodConsumption: 'Потребление за период: +{value}',
    checkAll: 'Проверь все четыре показания', saveThese: t('saveThese'), saving: 'Сохраняю…',
    alreadySaved: 'Эти показания уже были сохранены', readingsSaved: 'Показания сохранены',
    archive: 'Архив', history: 'История', historyLead: 'Показания из таблицы, последние записи сверху.',
    swipeDeleteHint: 'Свайп влево — удалить запись.', delete: 'Удалить', deleteRecord: 'Удалить запись',
    addRecord: 'Добавить запись', deleteConfirm: 'Удалить запись за {date}? Т1 {t1}, Т2 {t2}, вода {water}, газ {gas}.',
    recordDeleted: 'Запись удалена', deleteFailed: 'Не удалось удалить запись', sheetRecord: 'Запись в таблице',
    calculation: 'Расчёт', tariffs: 'Тарифы', lastTariffFromSheet: 'Последняя строка тарифов из таблицы',
    notFound: 'не найдена', dataOutdated: 'Данные устарели',
    tariffOutdatedNote: 'Значения ниже показаны для справки. Точный новый расчёт включим после обновления тарифов.',
    tariffFromSheet: 'тариф из таблицы', more: 'Ещё', settings: 'Настройки',
    accessNote: 'Доступ проверяется на сервере по Telegram-аккаунту.', language: 'Язык',
    languageNote: 'Язык интерфейса приложения', yourAccess: 'Твой доступ',
    ownerAccess: 'Владелец: полный доступ', tenantAccess: 'Арендатор: сводка, история, тарифы и показания',
    group: 'Группа', groupNote: 'Кнопка запуска доступна в разрешённой группе, данные — только владельцу и арендаторам',
    summaryToSend: 'Сводка для отправки', latestSummaryText: 'Текст последней сводки', copy: 'Копировать',
    balance: 'Баланс', balanceNote: 'В Mini App не показываем; служебная функция остаётся только владельцу в боте',
    theme: 'Тема', themeNote: 'Автоматически, как в Telegram и iOS', auto: 'авто',
    summaryCopied: 'Сводка скопирована', summaryUnavailable: 'Сводка пока недоступна',
    couldNotOpen: 'Не удалось открыть', tryAgain: 'Попробовать ещё раз'
  },
  en: {
    locale: 'en-US', currency: 'UAH', loading: 'Loading apartment data…', done: 'Done',
    brand: 'Kommunalochka', address: 'Kyivska, 29 · apt. 27',
    navHome: 'Home', navAdd: 'Add', navHistory: 'History', navTariffs: 'Tariffs', navMore: 'More',
    openTelegram: 'Open the app from Telegram', serverUnavailable: 'Server temporarily unavailable', serverError: 'Server error',
    perPeriod: 'this period', latestSummary: 'Latest summary', homeTitle: 'Everything about the apartment —<br>in one place',
    readingsHistoryTariffs: 'Readings, history and tariffs', toPay: 'Due from the latest summary',
    rentUtilitiesNote: 'Rent and utilities from the latest generated summary.',
    rent: 'Rent', utilities: 'Utilities', checkSummary: 'Please check this summary',
    summaryNotFullyParsed: 'The summary format was not fully recognized.', consumption: 'Consumption',
    electricityT1: 'Electricity T1', electricityT2: 'Electricity T2', water: 'Water', gas: 'Gas',
    addNewReadings: 'Add new readings', tariffsNeedUpdate: 'Tariffs need updating',
    lastTariffRow: 'Latest tariff row', dateNotSpecified: 'date not specified',
    tariffStaleNote: 'A new calculation after adding readings will be preliminary until tariffs are updated.',
    was: 'was', enterCurrent: 'Enter the current value', newReadings: 'New readings', addReadings: 'Add readings',
    addLead: 'The app shows consumption immediately and prevents entering a value below the previous one.',
    kwh: 'kWh', checkAndSave: 'Review and save', checkFirst: 'Review first, then save',
    checkFirstNote: 'Before saving, we will show period consumption and ask for confirmation.',
    lessThanPrevious: '{value} below the previous value — check the number', periodConsumption: 'Period consumption: +{value}',
    checkAll: 'Check all four readings', saveThese: 'Save these readings?', saving: 'Saving…',
    alreadySaved: 'These readings were already saved', readingsSaved: 'Readings saved',
    archive: 'Archive', history: 'History', historyLead: 'Readings from the spreadsheet, newest first.',
    swipeDeleteHint: 'Swipe left to delete a record.', delete: 'Delete', deleteRecord: 'Delete record',
    addRecord: 'Add record', deleteConfirm: 'Delete the record for {date}? T1 {t1}, T2 {t2}, water {water}, gas {gas}.',
    recordDeleted: 'Record deleted', deleteFailed: 'Could not delete the record', sheetRecord: 'Spreadsheet record',
    calculation: 'Calculation', tariffs: 'Tariffs', lastTariffFromSheet: 'Latest tariff row from the spreadsheet',
    notFound: 'not found', dataOutdated: 'Data is outdated',
    tariffOutdatedNote: 'The values below are for reference. Exact calculation will be enabled after tariffs are updated.',
    tariffFromSheet: 'tariff from spreadsheet', more: 'More', settings: 'Settings',
    accessNote: 'Access is verified on the server using your Telegram account.', language: 'Language',
    languageNote: 'App interface language', yourAccess: 'Your access',
    ownerAccess: 'Owner: full access', tenantAccess: 'Tenant: summary, history, tariffs and readings',
    group: 'Group', groupNote: 'The launch button is available in the allowed group; data is only for the owner and tenants',
    summaryToSend: 'Summary to send', latestSummaryText: 'Latest summary text', copy: 'Copy',
    balance: 'Balance', balanceNote: 'Not shown in the Mini App; the service function remains owner-only in the bot',
    theme: 'Theme', themeNote: 'Automatic, matching Telegram and iOS', auto: 'auto',
    summaryCopied: 'Summary copied', summaryUnavailable: 'Summary is not available yet',
    couldNotOpen: 'Could not open', tryAgain: 'Try again'
  }
};

let language = localStorage.getItem('kommunalochka-language') || 'uk';
if (!I18N[language]) language = 'uk';

function t(key, values = {}) {
  let text = I18N[language][key] || I18N.uk[key] || key;
  Object.entries(values).forEach(([name, value]) => {
    text = text.replaceAll(`{${name}}`, value);
  });
  return text;
}

function applyLanguage() {
  document.documentElement.lang = language;
  document.title = t('brand');
  const loadingText = $('#loadingText');
  if (loadingText) loadingText.textContent = t('loading');
  const brand = $('#brandName');
  if (brand) brand.textContent = t('brand');
  const address = $('#brandAddress');
  if (address) address.textContent = t('address');
  const toastEl = $('#toast');
  if (toastEl && !toastEl.classList.contains('show')) toastEl.textContent = t('done');
  $$('[data-i18n]').forEach(el => {
    const label = el.querySelector('[data-i18n-label]') || el;
    label.textContent = t(el.dataset.i18n);
  });
}

function setLanguage(next) {
  if (!I18N[next]) return;
  language = next;
  localStorage.setItem('kommunalochka-language', language);
  applyLanguage();
  if (state) {
    renderAll();
    go(currentPage);
  }
  haptic('light');
}

const SERVICE_NAMES = {
  'Газ (споживання)': { ru: 'Газ (потребление)', en: 'Gas (consumption)' },
  'Вивіз сміття': { ru: 'Вывоз мусора', en: 'Waste collection' },
  'Газ (доставка)': { ru: 'Газ (доставка)', en: 'Gas (delivery)' },
  'Електроенергія': { ru: 'Электричество', en: 'Electricity' },
  'Теплопостачання': { ru: 'Теплоснабжение', en: 'Heating' },
  'Вода/Каналізація': { ru: 'Вода/Канализация', en: 'Water/Sewage' },
  'Квартплата': { ru: 'Квартплата', en: 'Building fee' }
};

function serviceName(name) {
  return SERVICE_NAMES[name]?.[language] || name;
}

const WARNINGS = {
  'Коммуналка вычислена как сумма услуг': { uk: 'Комунальні обчислено як суму послуг', en: 'Utilities were calculated as the sum of services' },
  'Итог вычислен как аренда + коммуналка': { uk: 'Підсумок обчислено як оренда + комунальні', en: 'Total was calculated as rent + utilities' },
  'Аренда вычислена из итога': { uk: 'Оренду обчислено з підсумку', en: 'Rent was calculated from the total' },
  'Коммуналка вычислена из итога': { uk: 'Комунальні обчислено з підсумку', en: 'Utilities were calculated from the total' },
  'Аренда в сводке не указана': { uk: 'Оренду в підсумку не вказано', en: 'Rent is not specified in the summary' },
  'Аренда уже оплачена': { uk: 'Оренду вже оплачено', en: 'Rent is already paid' },
  'Учтён взаимозачёт ремонта': { uk: 'Врахововано взаємозалік ремонту', en: 'Repair offset included' },
  'Не найден итог к оплате': { uk: 'Не знайдено підсумок до сплати', en: 'Total due was not found' },
  'Аренда + коммуналка не сходятся с итогом': { uk: 'Оренда + комунальні не збігаються з підсумком', en: 'Rent + utilities do not match the total' },
  'Сумма услуг не сходится с коммуналкой': { uk: 'Сума послуг не збігається з комунальними', en: 'Service total does not match utilities' },
  'Нет разбивки аренды и коммуналки': { uk: 'Немає розбивки оренди та комунальних', en: 'No rent/utilities breakdown' }
};

function warningText(warning) {
  return WARNINGS[warning]?.[language] || warning;
}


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
  return Number(value).toLocaleString(I18N[language].locale, {
    minimumFractionDigits: digits,
    maximumFractionDigits: digits
  });
}
function money(value) { return `${fmt(value, 2)} ${t('currency')}`; }

async function api(action, payload = {}) {
  if (!tg?.initData) throw new Error(t('openTelegram'));
  const response = await fetch(API_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'text/plain;charset=utf-8' },
    body: JSON.stringify({ action, initData: tg.initData, payload })
  });
  if (!response.ok) throw new Error(t('serverUnavailable'));
  const result = await response.json();
  if (!result.ok) throw new Error(result.error?.message || t('serverError'));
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
    <em>+${fmt(delta)} ${t('perPeriod')}</em>
  </article>`;
}

function renderHome() {
  const { latest, consumption, summary, tariffs } = state;
  $('#homeContent').innerHTML = `
    <div class="eyebrow">${t('latestSummary')}</div>
    <h1>${t('homeTitle')}</h1>
    <p class="lead">${esc(summary?.period || t('readingsHistoryTariffs'))}</p>
    <article class="glass hero">
      <small>${t('toPay')}</small>
      <div class="amount">${fmt(summary?.total, 2)} <span>${t('currency')}</span></div>
      <p>${t('rentUtilitiesNote')}</p>
      <div class="split">
        <div><span>${t('rent')}</span><b>${money(summary?.rent)}</b></div>
        <div><span>${t('utilities')}</span><b>${money(summary?.utilities)}</b></div>
      </div>
      ${summary?.details?.length ? `<div class="details">${summary.details.map(item =>
        `<div><span>${esc(serviceName(item.name))}</span><b>${money(item.value)}</b></div>`).join('')}</div>` : ''}
    </article>
    ${summary && summary.confidence && summary.confidence !== 'high' ? `<article class="glass notice"><div class="dot">!</div><div>
      <b>${t('checkSummary')}</b>
      <p>${esc((summary.warnings || []).map(warningText).join('. ') || t('summaryNotFullyParsed'))}</p>
    </div></article>` : ''}
    <div class="section-title"><h3>${t('consumption')}</h3><span>${esc(latest?.date || '')}</span></div>
    <div class="grid">
      ${meterCard('yellow', '⚡', t('electricityT1'), latest?.t1, '', consumption?.t1)}
      ${meterCard('purple', '◐', t('electricityT2'), latest?.t2, '', consumption?.t2)}
      ${meterCard('cyan', '●', t('water'), latest?.water, 'м³', consumption?.water)}
      ${meterCard('orange', '◆', t('gas'), latest?.gas, 'м³', consumption?.gas)}
    </div>
    <button class="cta" data-go="add">${t('addNewReadings')}</button>
    ${tariffs?.stale ? `<article class="glass notice"><div class="dot">!</div><div>
      <b>${t('tariffsNeedUpdate')}</b>
      <p>${t('lastTariffRow')}: ${esc(tariffs.date || t('dateNotSpecified'))}. ${t('tariffStaleNote')}</p>
    </div></article>` : ''}
  `;
  bindGoButtons();
}

function field(name, label, previous, unit) {
  return `<div class="field">
    <label>${label} <span>${t('was')} ${fmt(previous)}</span></label>
    <div class="input-wrap">
      <input inputmode="decimal" autocomplete="off" name="${name}" data-prev="${previous}" placeholder="${previous}">
      <span class="unit">${unit}</span>
    </div>
    <div class="delta">${t('enterCurrent')}</div>
  </div>`;
}

function renderAdd() {
  const latest = state.latest;
  $('#addContent').innerHTML = `
    <div class="eyebrow">${t('newReadings')}</div><h2>${t('addReadings')}</h2>
    <p class="lead">${t('addLead')}</p>
    <form id="readingsForm" class="glass form">
      ${field('t1', t('electricityT1'), latest.t1, t('kwh'))}
      ${field('t2', t('electricityT2'), latest.t2, t('kwh'))}
      ${field('water', t('water'), latest.water, 'м³')}
      ${field('gas', t('gas'), latest.gas, 'м³')}
    </form>
    <button class="cta" id="saveBtn">${t('checkAndSave')}</button>
    <article class="glass notice"><div class="dot">✓</div><div>
      <b>${t('checkFirst')}</b>
      <p>${t('checkFirstNote')}</p>
    </div></article>`;

  $$('input[data-prev]').forEach(input => {
    const delta = input.closest('.field').querySelector('.delta');
    input.addEventListener('input', () => {
      input.value = input.value.replace(/[^0-9.,]/g, '');
      const value = Number(input.value.replace(',', '.'));
      const prev = Number(input.dataset.prev);
      if (!input.value || !Number.isFinite(value)) {
        delta.textContent = t('enterCurrent');
        delta.className = 'delta';
      } else if (value < prev) {
        delta.textContent = t('lessThanPrevious', { value: fmt(prev - value) });
        delta.className = 'delta bad';
      } else {
        delta.textContent = t('periodConsumption', { value: fmt(value - prev) });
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
      toast(t('checkAll'));
      return;
    }
    values[input.name] = value;
  }

  const latest = state.latest;
  const text = [
    `Т1: ${fmt(values.t1)} (+${fmt(values.t1 - latest.t1)})`,
    `Т2: ${fmt(values.t2)} (+${fmt(values.t2 - latest.t2)})`,
    `${t('water')}: ${fmt(values.water)} (+${fmt(values.water - latest.water)})`,
    `${t('gas')}: ${fmt(values.gas)} (+${fmt(values.gas - latest.gas)})`,
    '',
    t('saveThese')
  ].join('\n');

  const confirmed = tg?.showConfirm
    ? await new Promise(resolve => tg.showConfirm(text, resolve))
    : window.confirm(text);
  if (!confirmed) return;

  const button = $('#saveBtn');
  button.disabled = true;
  button.textContent = t('saving');
  try {
    const result = await api('submitReadings', values);
    notify('success');
    toast(result.duplicate ? t('alreadySaved') : t('readingsSaved'));
    state = await api('bootstrap');
    renderAll();
    go('home');
  } catch (error) {
    notify('error');
    toast(error.message);
  } finally {
    button.disabled = false;
    button.textContent = t('checkAndSave');
  }
}

function renderHistory() {
  const isOwner = state.role === 'owner';
  $('#historyContent').innerHTML = `
    <div class="eyebrow">${t('archive')}</div><h2>${t('history')}</h2>
    <p class="lead">${t('historyLead')}${isOwner ? ' ' + t('swipeDeleteHint') : ''}</p>
    ${state.history.map((row, index) => {
      const prev = state.history[index + 1];
      const delta = prev ? `+${fmt(row.t1 - prev.t1)} / +${fmt(row.t2 - prev.t2)} / +${fmt(row.water - prev.water)} / +${fmt(row.gas - prev.gas)}` : '';
      const card = `<article class="glass history-card">
        <div class="history-head"><div><b>${esc(row.date)}</b><br><span>${esc(cleanUser(row.user))}</span></div>
        ${delta ? `<span class="pill">${delta}</span>` : ''}</div>
        <div class="chips">
          <div class="chip"><span>Т1</span><b>${fmt(row.t1)}</b></div>
          <div class="chip"><span>Т2</span><b>${fmt(row.t2)}</b></div>
          <div class="chip"><span>${t('water')}</span><b>${fmt(row.water)}</b></div>
          <div class="chip"><span>${t('gas')}</span><b>${fmt(row.gas)}</b></div>
        </div>
      </article>`;
      if (!isOwner) return card;
      return `<div class="swipe-wrap">
        <button class="swipe-delete" data-delete-index="${index}" aria-label="${t('deleteRecord')}">${t('delete')}</button>
        <div class="swipe-card">${card}</div>
      </div>`;
    }).join('')}
    <button class="cta" data-go="add">${t('addRecord')}</button>`;
  bindGoButtons();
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
        t('deleteConfirm', { date: row.date, t1: fmt(row.t1), t2: fmt(row.t2), water: fmt(row.water), gas: fmt(row.gas) })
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
        toast(t('recordDeleted'));
        notify('success');
      } catch (error) {
        button.disabled = false;
        button.textContent = t('delete');
        toast(error.message || t('deleteFailed'));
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
  return String(user || '').replace(/\s*\(ID:\s*\d+\)\s*/g, '') || t('sheetRecord');
}

function renderTariffs() {
  const tariffs = state.tariffs;
  $('#tariffsContent').innerHTML = `
    <div class="eyebrow">${t('calculation')}</div><h2>${t('tariffs')}</h2>
    <p class="lead">${t('lastTariffFromSheet')}: ${esc(tariffs.date || t('notFound'))}.</p>
    ${tariffs.stale ? `<article class="glass notice" style="margin:0 0 14px"><div class="dot">!</div><div>
      <b>${t('dataOutdated')}</b><p>${t('tariffOutdatedNote')}</p>
    </div></article>` : ''}
    <div class="glass list">
      ${tariffs.items.map(item => `<div class="row">
        <div class="grow"><b>${esc(serviceName(item.name))}</b><span>${t('tariffFromSheet')}</span></div>
        <span class="value">${fmt(item.value, item.value < 10 ? 5 : 2)}</span>
      </div>`).join('')}
    </div>`;
}

function renderMore() {
  const isOwner = state.role === 'owner';
  $('#moreContent').innerHTML = `
    <div class="eyebrow">${t('more')}</div><h2>${t('settings')}</h2>
    <p class="lead">${t('accessNote')}</p>
    <div class="glass list">
      <div class="row"><div class="grow"><b>${t('language')}</b><span>${t('languageNote')}</span></div>
        <div class="lang-switch" role="group" aria-label="${t('language')}">
          <button class="${language === 'uk' ? 'active' : ''}" data-lang="uk">УКР</button>
          <button class="${language === 'ru' ? 'active' : ''}" data-lang="ru">РУС</button>
          <button class="${language === 'en' ? 'active' : ''}" data-lang="en">ENG</button>
        </div>
      </div>
      <div class="row"><div class="grow"><b>${t('yourAccess')}</b><span>${isOwner ? t('ownerAccess') : t('tenantAccess')}</span></div><span class="pill">${isOwner ? 'owner' : 'tenant'}</span></div>
      <div class="row"><div class="grow"><b>${t('group')}</b><span>${t('groupNote')}</span></div></div>
      <div class="row"><div class="grow"><b>${t('summaryToSend')}</b><span>${t('latestSummaryText')}</span></div><button class="mini-btn" id="copySummary">${t('copy')}</button></div>
      ${isOwner ? `<div class="row"><div class="grow"><b>${t('balance')}</b><span>${t('balanceNote')}</span></div><span class="pill">owner only</span></div>` : ''}
      <div class="row"><div class="grow"><b>${t('theme')}</b><span>${t('themeNote')}</span></div><span class="value">${t('auto')}</span></div>
    </div>`;
  $$('[data-lang]').forEach(button => {
    button.onclick = () => setLanguage(button.dataset.lang);
  });
  $('#copySummary')?.addEventListener('click', async () => {
    const text = state.summary?.text || '';
    try {
      await navigator.clipboard.writeText(text);
      toast(t('summaryCopied'));
      notify('success');
    } catch (_) {
      tg?.showAlert?.(text || t('summaryUnavailable'));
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
    <h2>${t('couldNotOpen')}</h2>
    <p>${esc(error.message || error)}</p>
    <button class="cta" onclick="location.reload()">${t('tryAgain')}</button>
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
  applyLanguage();
  $$('.tab').forEach(button => button.addEventListener('click', () => go(button.dataset.page)));
  try {
    state = await api('bootstrap');
    $('#loading').remove();
    $('#app').hidden = false;
    $('#tabbar').hidden = false;
    renderAll();
  } catch (error) {
    showError(error);
  }
}

init();
