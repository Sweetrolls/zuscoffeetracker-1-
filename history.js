/* history.js — History calendar, period summaries, and purchase management */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');

  var page = document.querySelector('main.page');
  var legacyToolbar = document.querySelector('.period-toolbar');
  var legacySummary = document.querySelector('.history-summary');
  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  if (!page || !body) return;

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
    var d = new Date((p.date || '') + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }
  function imageFor(p) {
    var menu = Array.isArray(Store.MENU) ? Store.MENU : [];
    var item = menu.find(function (x) { return x.name === p.drink; });
    return item && item.image ? item.image : FALLBACK_IMAGE;
  }
  function purchases() { return Store.getPurchases() || []; }
  function periodLabel() {
    if (period === 'day') return anchor.toLocaleDateString('en-MY', { day: 'numeric', month: 'short', year: 'numeric' });
    if (period === 'year') return String(anchor.getFullYear());
    return anchor.toLocaleDateString('en-MY', { month: 'short', year: 'numeric' });
  }
  function inPeriod(p) {
    var d = dateFromPurchase(p);
    if (!d) return false;
    if (period === 'day') return dateKey(d) === dateKey(anchor);
    if (period === 'year') return d.getFullYear() === anchor.getFullYear();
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
  function totalPrice(rows) { return rows.reduce(function (sum, p) { return sum + Number(p.price || 0); }, 0); }

  var section = document.createElement('section');
  section.className = 'history-tracker';
  section.setAttribute('aria-label', 'Purchase history calendar');
  section.innerHTML = '<div class="history-tracker-toolbar">' +
    '<div class="history-period-tabs" role="tablist" aria-label="Choose date range">' +
      '<button type="button" data-period="day">Day</button><button type="button" data-period="month" class="active">Month</button><button type="button" data-period="year">Year</button>' +
    '</div><div class="history-date-nav"><button type="button" id="history-prev" aria-label="Previous period">‹</button><strong id="history-date-label"></strong><button type="button" id="history-next" aria-label="Next period">›</button></div>' +
    '</div><div class="history-subview-row" id="history-subview-row"><div class="history-subview-tabs" role="group" aria-label="Month display">' +
      '<button type="button" data-subview="calendar" class="active">Calendar</button><button type="button" data-subview="collage">Cup Collage</button>' +
    '</div></div><div id="history-visual" class="history-visual"></div>' +
    '<div class="history-stats" aria-label="Period summary">' +
      '<article class="history-stat"><span>Total Cups</span><strong id="history-total-cups">0</strong></article>' +
      '<article class="history-stat"><span>Total Spend</span><strong id="history-total-spend">RM 0.00</strong></article>' +
      '<article class="history-stat history-stat-average"><span>Daily Average</span><strong id="history-daily-average">0.0 cups · RM 0.00/day</strong></article>' +
    '</div>';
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
    rows.forEach(function (p) { var card = document.createElement('div'); card.className = 'history-day-drink'; card.appendChild(sticker(p, 'day-sticker', p.drink)); var name = document.createElement('strong'); name.textContent = p.drink || 'Coffee'; var price = document.createElement('span'); price.textContent = 'RM ' + Number(p.price || 0).toFixed(2); card.append(name, price); wrap.appendChild(card); });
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
  function render() {
    var allForPeriod = selectedPurchases();
    var rows = filteredPurchases();
    var total = allForPeriod.length, spend = totalPrice(allForPeriod);
    var days = period === 'day' ? 1 : period === 'year' ? (new Date(anchor.getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365) : new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
    section.querySelector('#history-date-label').textContent = periodLabel();
    section.querySelector('#history-total-cups').textContent = total;
    section.querySelector('#history-total-spend').textContent = 'RM ' + spend.toFixed(2);
    section.querySelector('#history-daily-average').textContent = (total / days).toFixed(1) + ' cups · RM ' + (spend / days).toFixed(2) + '/day';
    section.querySelector('#history-subview-row').hidden = period !== 'month';
    var visual = section.querySelector('#history-visual'); visual.replaceChildren();
    if (period === 'day') visual.appendChild(renderDay(rows));
    else if (period === 'year') visual.appendChild(renderYear(allForPeriod));
    else visual.appendChild(subview === 'collage' ? renderCollage(rows) : renderCalendar(allForPeriod));
    setActiveTabs();

    // Keep the existing searchable purchase list and its edit/delete interactions below the new tracker.
    if (body) {
      var sorted = rows.slice().sort(function (a, b) { return (dateFromPurchase(b) || 0) - (dateFromPurchase(a) || 0); });
      body.innerHTML = sorted.length ? sorted.map(function (p) {
        var id = String(p.id || '').replace(/[&<>"']/g, '');
        var name = String(p.drink || 'Coffee').replace(/[&<>"']/g, '');
        return '<article class="history-card" data-id="' + id + '"><img src="' + imageFor(p) + '" alt="' + name + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\'"><div class="history-card-info"><strong>' + name + '</strong><span>' + (p.date || '') + (p.time ? ' · ' + p.time : '') + '</span></div><strong>RM ' + Number(p.price || 0).toFixed(2) + '</strong></article>';
      }).join('') : '<div class="history-empty">No purchases logged for this period. Try another date or log your first cup.</div>';
    }
  }
  section.addEventListener('click', function (e) {
    var periodButton = e.target.closest('[data-period]');
    var subviewButton = e.target.closest('[data-subview]');
    if (periodButton) { period = periodButton.dataset.period; render(); }
    if (subviewButton) { subview = subviewButton.dataset.subview; render(); }
  });
  section.querySelector('#history-prev').addEventListener('click', function () { shift(-1); });
  section.querySelector('#history-next').addEventListener('click', function () { shift(1); });
  function shift(delta) {
    if (period === 'day') anchor.setDate(anchor.getDate() + delta);
    else if (period === 'year') anchor.setFullYear(anchor.getFullYear() + delta);
    else anchor.setMonth(anchor.getMonth() + delta);
    render();
  }
  if (searchEl) searchEl.addEventListener('input', render);
  if (catEl) catEl.addEventListener('change', render);
  window.addEventListener('storage', render);
  render();
  if (window.lucide) lucide.createIcons();
})();
