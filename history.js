/* history.js — History calendar, period summaries, filters, and purchase management */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');

  var page = document.querySelector('main.page');
  var legacyToolbar = document.querySelector('.period-toolbar');
  var legacySummary = document.querySelector('.history-summary');
  var list = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  if (!page || !list) return;

  var period = 'month';
  var subview = 'calendar';
  var anchor = new Date();
  anchor.setHours(0, 0, 0, 0);
  var editingId = null;
  var deletingId = null;
  var FALLBACK_IMAGE = 'IMS566/ZUS%20IMAGE/images_(2).jpg';

  function pad(n) { return String(n).padStart(2, '0'); }
  function dateKey(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function dateFromPurchase(p) {
    if (!p || !/^\d{4}-\d{2}-\d{2}$/.test(String(p.date || ''))) return null;
    var d = new Date(p.date + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }
  function imageFor(p) {
    var menu = Array.isArray(Store.MENU) ? Store.MENU : [];
    var item = menu.find(function (x) { return x.name === p.drink; });
    return item && item.image ? item.image : FALLBACK_IMAGE;
  }
  function purchases() { return Store.getPurchases() || []; }
  function weekStart(d) {
    var start = new Date(d);
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start;
  }
  function periodLabel() {
    if (period === 'day') return anchor.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
    if (period === 'year') return String(anchor.getFullYear());
    if (period === 'week') {
      var start = weekStart(anchor), end = new Date(start);
      end.setDate(end.getDate() + 6);
      return start.toLocaleDateString('en-MY', { day: 'numeric', month: 'short' }) + ' – ' + end.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
    }
    return anchor.toLocaleDateString('en-MY', { month: 'long', year: 'numeric' });
  }
  function inPeriod(p) {
    var d = dateFromPurchase(p);
    if (!d) return false;
    if (period === 'day') return dateKey(d) === dateKey(anchor);
    if (period === 'year') return d.getFullYear() === anchor.getFullYear();
    if (period === 'week') return dateKey(weekStart(d)) === dateKey(weekStart(anchor));
    return d.getFullYear() === anchor.getFullYear() && d.getMonth() === anchor.getMonth();
  }
  function filteredPurchases() {
    var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
    return purchases().filter(function (p) {
      var text = [p.drink, p.notes, p.category].join(' ').toLowerCase();
      return inPeriod(p) && (!catEl || !catEl.value || p.category === catEl.value) && (!q || text.indexOf(q) !== -1);
    });
  }
  function selectedPurchases() { return purchases().filter(inPeriod); }
  function totalPrice(rows) { return rows.reduce(function (sum, p) { return sum + (Number(p.price) || 0); }, 0); }
  function addStyles() {
    if (document.getElementById('history-tracker-styles')) return;
    var style = document.createElement('style');
    style.id = 'history-tracker-styles';
    style.textContent = [
      '.history-tracker{margin:18px 0 24px;background:#fff;border:1px solid #e6e4dc;border-radius:16px;padding:20px;box-shadow:0 4px 20px rgba(26,43,73,.08)}',
      '.history-tracker-toolbar,.history-date-nav,.history-period-tabs,.history-subview-tabs{display:flex;align-items:center;gap:8px}',
      '.history-tracker-toolbar{justify-content:space-between;flex-wrap:wrap}',
      '.history-period-tabs,.history-subview-tabs{padding:4px;background:#f4f1ea;border-radius:12px}',
      '.history-tracker button{font:inherit;cursor:pointer}',
      '.history-period-tabs button,.history-subview-tabs button{border:0;background:transparent;color:#6b7a99;font-weight:700;padding:9px 13px;border-radius:9px}',
      '.history-period-tabs button.active,.history-subview-tabs button.active{background:#1a2b49;color:#fff}',
      '.history-date-nav button{width:38px;height:38px;border:1px solid #e6e4dc;border-radius:10px;background:#fff;color:#1a2b49;font-size:21px}',
      '.history-date-nav strong{min-width:190px;text-align:center}',
      '.history-subview-row{margin-top:16px}.history-subview-tabs{width:max-content;margin:auto}',
      '.history-stats{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin-top:18px}',
      '.history-stat{padding:14px 16px;border-radius:12px;background:#f8f9fa;display:flex;flex-direction:column;gap:4px}',
      '.history-stat span{font-size:12px;color:#6b7a99;font-weight:700}.history-stat strong{font-size:18px;color:#1a2b49}',
      '.history-calendar-grid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:6px;margin-top:18px}',
      '.history-weekday{text-align:center;color:#6b7a99;font-size:12px;font-weight:800;padding:7px 0}',
      '.history-calendar-cell{position:relative;min-height:84px;border:1px solid #e6e4dc;border-radius:10px;background:#fff;padding:6px;overflow:hidden}',
      '.history-calendar-cell.is-blank{border-color:transparent;background:transparent}.history-calendar-cell.is-empty{background:#f8f9fa}',
      '.history-calendar-cell.has-drinks{border-color:#d4a373;background:#fcf8f3}',
      '.history-day-number{position:absolute;right:7px;bottom:5px;font-size:11px;font-weight:800;color:#6b7a99}',
      '.calendar-sticker-stack{display:flex;flex-wrap:wrap;gap:3px;max-width:70%}.calendar-sticker{width:30px;height:30px;object-fit:cover;border-radius:8px;background:#f4f1ea}',
      '.cup-count-badge{position:absolute;right:6px;top:5px;border-radius:99px;background:#1a2b49;color:#fff;padding:2px 6px;font-size:10px;font-weight:800}',
      '.history-cup-collage{display:grid;grid-template-columns:repeat(auto-fill,minmax(92px,1fr));gap:12px;margin-top:18px}',
      '.collage-sticker{width:100%;aspect-ratio:1;object-fit:cover;border-radius:14px;background:#f4f1ea;box-shadow:0 3px 12px rgba(26,43,73,.12)}',
      '.history-day-view{display:grid;grid-template-columns:repeat(auto-fill,minmax(220px,1fr));gap:12px;margin-top:18px}',
      '.history-day-drink{display:flex;align-items:center;gap:12px;padding:12px;border:1px solid #e6e4dc;border-radius:12px}',
      '.day-sticker,.year-sticker{width:58px;height:58px;object-fit:cover;border-radius:10px;background:#f4f1ea}',
      '.history-day-drink strong,.history-day-drink span{display:block}.history-day-drink span{font-size:13px;color:#6b7a99}',
      '.history-year-grid{display:grid;grid-template-columns:repeat(4,minmax(0,1fr));gap:10px;margin-top:18px}',
      '.history-year-card{min-height:100px;border:1px solid #e6e4dc;border-radius:12px;padding:12px;display:grid;grid-template-columns:1fr auto;align-items:center;gap:4px}',
      '.history-year-card span{font-size:12px;color:#6b7a99}.history-year-card img{grid-column:2;grid-row:1/3}',
      '.history-visual-empty{grid-column:1/-1;text-align:center;padding:32px;color:#6b7a99}',
      '.history-cards{display:grid;gap:10px}.history-card{display:grid;grid-template-columns:64px minmax(0,1fr) auto auto;align-items:center;gap:14px;padding:12px 14px;border:1px solid #e6e4dc;border-radius:14px;background:#fff}',
      '.history-card>img{width:64px;height:64px;object-fit:cover;border-radius:12px;background:#f4f1ea}.history-card-info{min-width:0}.history-card-info strong,.history-card-info span{display:block}.history-card-info strong{font-weight:800}.history-card-info span{font-size:12px;color:#6b7a99;margin-top:3px}.history-card-price{white-space:nowrap;font-weight:800}',
      '.history-card-actions{display:flex;gap:6px}.history-card-actions button{border:0;border-radius:9px;padding:8px 10px;background:#f4f1ea;color:#1a2b49;font-weight:700}.history-card-actions button[data-action="delete"]{color:#c6453d}',
      '.history-empty{padding:28px;text-align:center;color:#6b7a99;background:#fff;border-radius:14px}',
      '@media(max-width:650px){.history-tracker{padding:14px}.history-tracker-toolbar{gap:12px}.history-period-tabs{width:100%;justify-content:space-between}.history-period-tabs button{padding:8px 10px}.history-date-nav{width:100%;justify-content:center}.history-date-nav strong{min-width:0}.history-stats{grid-template-columns:1fr 1fr}.history-stat-average{grid-column:1/-1}.history-calendar-cell{min-height:58px;padding:4px}.calendar-sticker{width:20px;height:20px}.history-year-grid{grid-template-columns:repeat(2,minmax(0,1fr))}.history-card{grid-template-columns:48px minmax(0,1fr) auto;gap:9px}.history-card>img{width:48px;height:48px}.history-card-price{grid-column:2}.history-card-actions{grid-column:3;grid-row:1/3;flex-direction:column}.history-card-actions button{padding:7px 8px}}'
    ].join('\n');
    document.head.appendChild(style);
  }

  addStyles();
  var section = document.createElement('section');
  section.className = 'history-tracker';
  section.setAttribute('aria-label', 'Purchase history calendar');
  section.innerHTML = '<div class="history-tracker-toolbar"><div class="history-period-tabs" role="group" aria-label="Choose date range">' +
    '<button type="button" data-period="day">Day</button><button type="button" data-period="week">Week</button><button type="button" data-period="month" class="active">Month</button><button type="button" data-period="year">Year</button>' +
    '</div><div class="history-date-nav"><button type="button" id="history-prev" aria-label="Previous period">‹</button><strong id="history-date-label"></strong><button type="button" id="history-next" aria-label="Next period">›</button></div></div>' +
    '<div class="history-subview-row" id="history-subview-row"><div class="history-subview-tabs" role="group" aria-label="Month display"><button type="button" data-subview="calendar" class="active">Calendar</button><button type="button" data-subview="collage">Cup Collage</button></div></div>' +
    '<div id="history-visual" class="history-visual"></div><div class="history-stats" aria-label="Period summary">' +
    '<article class="history-stat"><span>Total Cups</span><strong id="history-total-cups">0</strong></article>' +
    '<article class="history-stat"><span>Total Spend</span><strong id="history-total-spend">RM 0.00</strong></article>' +
    '<article class="history-stat history-stat-average"><span>Daily Average</span><strong id="history-daily-average">0.0 cups · RM 0.00/day</strong></article></div>';
  if (legacyToolbar) legacyToolbar.insertAdjacentElement('beforebegin', section);
  else page.insertBefore(section, page.children[1] || null);
  if (legacyToolbar) legacyToolbar.hidden = true;
  if (legacySummary) legacySummary.hidden = true;

  function setActiveTabs() {
    section.querySelectorAll('[data-period]').forEach(function (b) { b.classList.toggle('active', b.dataset.period === period); });
    section.querySelectorAll('[data-subview]').forEach(function (b) { b.classList.toggle('active', b.dataset.subview === subview); });
  }
  function sticker(p, cls, title) {
    var img = document.createElement('img');
    img.className = cls;
    img.src = imageFor(p);
    img.alt = p.drink || 'Coffee';
    img.title = title || p.drink || 'Coffee';
    img.loading = 'lazy';
    img.onerror = function () { this.onerror = null; this.src = FALLBACK_IMAGE; };
    return img;
  }
  function renderCalendar(rows) {
    var year = anchor.getFullYear(), month = anchor.getMonth();
    var offset = (new Date(year, month, 1).getDay() + 6) % 7;
    var days = new Date(year, month + 1, 0).getDate();
    var byDay = {};
    rows.forEach(function (p) { var d = dateFromPurchase(p); if (d) (byDay[d.getDate()] || (byDay[d.getDate()] = [])).push(p); });
    var grid = document.createElement('div'); grid.className = 'history-calendar-grid';
    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (d) { var w = document.createElement('div'); w.className = 'history-weekday'; w.textContent = d; grid.appendChild(w); });
    for (var i = 0; i < offset; i++) { var blank = document.createElement('div'); blank.className = 'history-calendar-cell is-blank'; grid.appendChild(blank); }
    for (var day = 1; day <= days; day++) {
      var cell = document.createElement('div'); cell.className = 'history-calendar-cell';
      var drinks = byDay[day] || [];
      if (!drinks.length) { cell.classList.add('is-empty'); var number = document.createElement('span'); number.className = 'history-day-number'; number.textContent = day; cell.appendChild(number); }
      else {
        cell.classList.add('has-drinks'); cell.setAttribute('aria-label', day + ': ' + drinks.length + (drinks.length === 1 ? ' cup' : ' cups'));
        cell.title = drinks.map(function (p) { return p.drink; }).join(', ');
        var stack = document.createElement('div'); stack.className = 'calendar-sticker-stack';
        drinks.slice(0, 3).forEach(function (p) { stack.appendChild(sticker(p, 'calendar-sticker', p.drink)); });
        cell.appendChild(stack);
        if (drinks.length > 1) { var badge = document.createElement('span'); badge.className = 'cup-count-badge'; badge.textContent = drinks.length; cell.appendChild(badge); }
        var dayLabel = document.createElement('span'); dayLabel.className = 'history-day-number'; dayLabel.textContent = day; cell.appendChild(dayLabel);
      }
      grid.appendChild(cell);
    }
    return grid;
  }
  function renderCollage(rows) {
    var collage = document.createElement('div'); collage.className = 'history-cup-collage';
    rows.forEach(function (p) { collage.appendChild(sticker(p, 'collage-sticker', p.drink)); });
    if (!rows.length) collage.innerHTML = '<p class="history-visual-empty">No cups logged for this month.</p>';
    return collage;
  }
  function renderDay(rows) {
    var wrap = document.createElement('div'); wrap.className = 'history-day-view';
    rows.forEach(function (p) {
      var card = document.createElement('div'); card.className = 'history-day-drink'; card.appendChild(sticker(p, 'day-sticker', p.drink));
      var name = document.createElement('div'); var title = document.createElement('strong'); title.textContent = p.drink || 'Coffee';
      var price = document.createElement('span'); price.textContent = 'RM ' + (Number(p.price) || 0).toFixed(2); name.append(title, price); card.appendChild(name); wrap.appendChild(card);
    });
    if (!rows.length) wrap.innerHTML = '<p class="history-visual-empty">No cups logged for this day.</p>';
    return wrap;
  }
  function renderYear(rows) {
    var grid = document.createElement('div'); grid.className = 'history-year-grid';
    for (var m = 0; m < 12; m++) {
      var monthRows = rows.filter(function (p) { var d = dateFromPurchase(p); return d && d.getMonth() === m; });
      var card = document.createElement('article'); card.className = 'history-year-card';
      var title = document.createElement('strong'); title.textContent = new Date(anchor.getFullYear(), m, 1).toLocaleDateString('en-MY', { month: 'short' });
      var count = document.createElement('span'); count.textContent = monthRows.length + (monthRows.length === 1 ? ' cup' : ' cups');
      card.append(title, count);
      if (monthRows.length) card.appendChild(sticker(monthRows[0], 'year-sticker', monthRows[0].drink));
      grid.appendChild(card);
    }
    return grid;
  }
  function renderList(rows) {
    list.replaceChildren();
    var sorted = rows.slice().sort(function (a, b) { return (dateFromPurchase(b) || 0) - (dateFromPurchase(a) || 0); });
    if (!sorted.length) {
      var empty = document.createElement('div'); empty.className = 'history-empty';
      empty.textContent = 'No purchases logged for this period. Try another date or log your first cup.'; list.appendChild(empty); return;
    }
    sorted.forEach(function (p) {
      var card = document.createElement('article'); card.className = 'history-card'; card.dataset.id = p.id || '';
      var img = sticker(p, '', p.drink); img.alt = p.drink || 'Coffee'; card.appendChild(img);
      var info = document.createElement('div'); info.className = 'history-card-info';
      var name = document.createElement('strong'); name.textContent = p.drink || 'Coffee';
      var details = [p.date, p.time, p.size, p.category, p.notes].filter(Boolean).join(' · ');
      var meta = document.createElement('span'); meta.textContent = details;
      info.append(name, meta); card.appendChild(info);
      var price = document.createElement('strong'); price.className = 'history-card-price'; price.textContent = 'RM ' + (Number(p.price) || 0).toFixed(2); card.appendChild(price);
      var actions = document.createElement('div'); actions.className = 'history-card-actions';
      var edit = document.createElement('button'); edit.type = 'button'; edit.dataset.action = 'edit'; edit.textContent = 'Edit'; edit.setAttribute('aria-label', 'Edit ' + (p.drink || 'purchase'));
      var del = document.createElement('button'); del.type = 'button'; del.dataset.action = 'delete'; del.textContent = 'Delete'; del.setAttribute('aria-label', 'Delete ' + (p.drink || 'purchase'));
      actions.append(edit, del); card.appendChild(actions); list.appendChild(card);
    });
  }
  function render() {
    var allForPeriod = selectedPurchases();
    var rows = filteredPurchases();
    var total = allForPeriod.length, spend = totalPrice(allForPeriod);
    var days;
    if (period === 'day') days = 1;
    else if (period === 'year') days = new Date(anchor.getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365;
    else if (period === 'week') days = 7;
    else days = new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
    section.querySelector('#history-date-label').textContent = periodLabel();
    section.querySelector('#history-total-cups').textContent = total;
    section.querySelector('#history-total-spend').textContent = 'RM ' + spend.toFixed(2);
    section.querySelector('#history-daily-average').textContent = (total / days).toFixed(1) + ' cups · RM ' + (spend / days).toFixed(2) + '/day';
    section.querySelector('#history-subview-row').hidden = period !== 'month';
    var visual = section.querySelector('#history-visual'); visual.replaceChildren();
    if (period === 'day') visual.appendChild(renderDay(rows));
    else if (period === 'year') visual.appendChild(renderYear(allForPeriod));
    else if (period === 'week') visual.appendChild(renderDay(rows));
    else visual.appendChild(subview === 'collage' ? renderCollage(rows) : renderCalendar(allForPeriod));
    setActiveTabs();
    renderList(rows);
    if (window.lucide) lucide.createIcons();
  }
  function findPurchase(id) { return purchases().find(function (p) { return String(p.id) === String(id); }); }
  function showModal(id) { var el = document.getElementById(id); if (el) el.style.display = 'grid'; }
  function hideModal(id) { var el = document.getElementById(id); if (el) el.style.display = 'none'; }
  function openEdit(id) {
    var p = findPurchase(id); if (!p) return;
    editingId = p.id;
    document.getElementById('e-drink').value = p.drink || '';
    document.getElementById('e-category').value = p.category || '';
    document.getElementById('e-size').value = p.size || 'Medium';
    document.getElementById('e-price').value = Number(p.price) || 0;
    document.getElementById('e-date').value = p.date || dateKey(new Date());
    document.getElementById('e-notes').value = p.notes || '';
    showModal('edit-backdrop');
    document.getElementById('e-drink').focus();
  }
  section.addEventListener('click', function (e) {
    var periodButton = e.target.closest('[data-period]');
    var subviewButton = e.target.closest('[data-subview]');
    if (periodButton) { period = periodButton.dataset.period; render(); }
    if (subviewButton) { subview = subviewButton.dataset.subview; render(); }
  });
  list.addEventListener('click', function (e) {
    var button = e.target.closest('[data-action]');
    if (!button) return;
    var card = button.closest('[data-id]');
    if (!card) return;
    if (button.dataset.action === 'edit') openEdit(card.dataset.id);
    if (button.dataset.action === 'delete') {
      var p = findPurchase(card.dataset.id); if (!p) return;
      deletingId = p.id;
      document.getElementById('del-msg').textContent = 'Delete ' + (p.drink || 'this purchase') + ' from your history? This cannot be undone.';
      showModal('del-backdrop');
    }
  });
  var editForm = document.getElementById('edit-form');
  if (editForm) editForm.addEventListener('submit', function (e) {
    e.preventDefault();
    var drink = document.getElementById('e-drink').value.trim();
    var price = Number(document.getElementById('e-price').value);
    var date = document.getElementById('e-date').value;
    if (!drink || !Number.isFinite(price) || price < 0 || !dateFromPurchase({ date: date })) return;
    Store.updatePurchase(editingId, {
      drink: drink,
      category: document.getElementById('e-category').value.trim(),
      size: document.getElementById('e-size').value,
      price: price,
      date: date,
      notes: document.getElementById('e-notes').value.trim()
    });
    hideModal('edit-backdrop'); editingId = null; render();
  });
  document.getElementById('edit-cancel').addEventListener('click', function () { hideModal('edit-backdrop'); editingId = null; });
  document.getElementById('del-cancel').addEventListener('click', function () { hideModal('del-backdrop'); deletingId = null; });
  document.getElementById('del-confirm').addEventListener('click', function () {
    if (deletingId !== null) Store.deletePurchase(deletingId);
    deletingId = null; hideModal('del-backdrop'); render();
  });
  ['edit-backdrop', 'del-backdrop'].forEach(function (id) {
    var backdrop = document.getElementById(id);
    if (backdrop) backdrop.addEventListener('click', function (e) {
      if (e.target === backdrop) { hideModal(id); editingId = null; deletingId = null; }
    });
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { hideModal('edit-backdrop'); hideModal('del-backdrop'); editingId = null; deletingId = null; }
  });
  section.querySelector('#history-prev').addEventListener('click', function () { shift(-1); });
  section.querySelector('#history-next').addEventListener('click', function () { shift(1); });
  function shift(delta) {
    if (period === 'day') anchor.setDate(anchor.getDate() + delta);
    else if (period === 'week') anchor.setDate(anchor.getDate() + (delta * 7));
    else if (period === 'year') anchor.setFullYear(anchor.getFullYear() + delta);
    else {
      var day = anchor.getDate();
      anchor.setDate(1);
      anchor.setMonth(anchor.getMonth() + delta);
      anchor.setDate(Math.min(day, new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate()));
    }
    render();
  }
  if (searchEl) searchEl.addEventListener('input', render);
  if (catEl) catEl.addEventListener('change', render);
  window.addEventListener('storage', render);
  render();
})();
