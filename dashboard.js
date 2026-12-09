/* dashboard.js — period navigator, coffee calendar and period totals */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('dashboard');

  var selectedPeriod = 'month';
  var cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  var visual = document.getElementById('dashboard-visual');
  var label = document.getElementById('period-label');
  var dateFormatter = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });
  var monthFormatter = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
  var imageFallback = 'IMS566/ZUS%20IMAGE/images_(2).jpg';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function iso(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }
  function purchases() { return Store.getPurchases().slice().sort(function (a, b) { return a.date.localeCompare(b.date); }); }
  function byPeriod() {
    var key = selectedPeriod === 'day' ? iso(cursor) : selectedPeriod === 'month' ? iso(new Date(cursor.getFullYear(), cursor.getMonth(), 1)).slice(0, 7) : String(cursor.getFullYear());
    return purchases().filter(function (p) { return selectedPeriod === 'day' ? p.date === key : p.date.indexOf(key) === 0; });
  }
  function drinkImage(name) {
    var item = Store.MENU.find(function (drink) { return drink.name === name; });
    return item ? item.image : imageFallback;
  }
  function periodDays() {
    if (selectedPeriod === 'day') return 1;
    if (selectedPeriod === 'month') return new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    return new Date(cursor.getFullYear(), 1, 29).getMonth() === 1 ? 366 : 365;
  }
  function updateLabel() {
    label.textContent = selectedPeriod === 'day' ? dateFormatter.format(cursor) : selectedPeriod === 'month' ? monthFormatter.format(cursor) : String(cursor.getFullYear());
    document.querySelectorAll('.period-tab').forEach(function (tab) {
      var active = tab.dataset.period === selectedPeriod;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }
  function sticker(purchase, className) {
    return '<img class="' + className + '" src="' + esc(drinkImage(purchase.drink)) + '" alt="' + esc(purchase.drink) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + imageFallback + '\'">';
  }
  function renderDay(list) {
    if (!list.length) return '<div class="period-empty"><span>☕</span><strong>No cups logged on this day</strong><p>Log a cup and it will appear here.</p></div>';
    return '<div class="day-cups-grid">' + list.map(function (p) {
      var time = p.time || p.timeOfDay || p.createdAt || 'Time not recorded';
      return '<article class="day-cup-card">' + sticker(p, 'day-cup-image') + '<div class="day-cup-info"><h3>' + esc(p.drink) + '</h3><p>' + esc(p.category || 'Coffee') + ' · ' + esc(p.size || 'Regular') + '</p><span class="cup-time">' + esc(time) + '</span><strong>' + Store.money(Number(p.price) || 0) + '</strong></div></article>';
    }).join('') + '</div>';
  }
  function monthPurchasesMap(list) {
    return list.reduce(function (groups, p) { (groups[p.date] = groups[p.date] || []).push(p); return groups; }, {});
  }
  function renderMonth(list) {
    var map = monthPurchasesMap(list);
    if (visual.dataset.view === 'collage') {
      var collage = list.length ? '<div class="cup-collage">' + list.map(function (p) {
        return '<article class="collage-cup">' + sticker(p, 'collage-image') + '<span>' + esc(p.drink) + '</span><small>' + esc(String(Number(p.date.slice(-2)))) + ' ' + esc(new Intl.DateTimeFormat('en', { month: 'short' }).format(cursor)) + '</small></article>';
      }).join('') + '</div>' : '<div class="period-empty"><span>☕</span><strong>No cups logged this month</strong><p>Your collage will fill up as you log drinks.</p></div>';
      return '<div class="visual-heading"><div><h2>Your cup collage</h2><p>Every drink logged this month, together.</p></div><button class="btn ghost sm" id="toggle-month-view" type="button">Calendar view</button></div>' + collage;
    }
    var first = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    var offset = (first.getDay() + 6) % 7;
    var days = new Date(cursor.getFullYear(), cursor.getMonth() + 1, 0).getDate();
    var cells = Array.from({ length: offset }, function () { return '<div class="calendar-cell calendar-blank" aria-hidden="true"></div>'; });
    for (var day = 1; day <= days; day++) {
      var dateKey = iso(new Date(cursor.getFullYear(), cursor.getMonth(), day));
      var cups = map[dateKey] || [];
      var cell = '<button type="button" class="calendar-cell ' + (cups.length ? 'has-cups' : 'is-empty') + '" data-date="' + dateKey + '" aria-label="' + day + ' ' + monthFormatter.format(cursor) + (cups.length ? ', ' + cups.length + ' cups' : ', no cups') + '">';
      cell += '<span class="calendar-date">' + day + '</span>';
      if (cups.length) {
        cell += '<span class="calendar-sticker-stack">' + cups.slice(0, 2).map(function (p) { return sticker(p, 'calendar-sticker'); }).join('') + '</span>';
        if (cups.length > 1) cell += '<span class="cup-count-badge">' + cups.length + '</span>';
        cell += '<span class="calendar-day-count">' + cups.length + (cups.length === 1 ? ' cup' : ' cups') + '</span>';
      }
      cell += '</button>';
      cells.push(cell);
    }
    return '<div class="visual-heading"><div><h2>Monthly coffee calendar</h2><p>Tap any day to see the cups you logged.</p></div><button class="btn ghost sm" id="toggle-month-view" type="button">Cup collage</button></div>' +
      '<div class="coffee-calendar"><div class="calendar-weekdays">' + ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map(function (d) { return '<span>' + d + '</span>'; }).join('') + '</div><div class="calendar-grid">' + cells.join('') + '</div></div>';
  }
  function renderYear(list) {
    var months = Array.from({ length: 12 }, function (_, i) {
      var monthDate = new Date(cursor.getFullYear(), i, 1);
      var entries = list.filter(function (p) { return Number(p.date.slice(5, 7)) === i + 1; });
      var spend = entries.reduce(function (sum, p) { return sum + (Number(p.price) || 0); }, 0);
      return '<button type="button" class="year-month-card" data-month="' + i + '"><span>' + esc(new Intl.DateTimeFormat('en', { month: 'short' }).format(monthDate)) + '</span><strong>' + entries.length + '</strong><small>' + (entries.length === 1 ? 'cup' : 'cups') + '</small><em>' + Store.money(spend) + '</em></button>';
    }).join('');
    return '<div class="visual-heading"><div><h2>' + cursor.getFullYear() + ' at a glance</h2><p>Cup count and spending by month.</p></div></div><div class="year-overview">' + months + '</div>';
  }
  function render() {
    updateLabel();
    var list = byPeriod();
    var spend = list.reduce(function (sum, p) { return sum + (Number(p.price) || 0); }, 0);
    document.getElementById('period-cups').textContent = list.length;
    document.getElementById('period-spend').textContent = Store.money(spend);
    document.getElementById('period-average').textContent = (list.length / periodDays()).toFixed(1);
    visual.innerHTML = selectedPeriod === 'day' ? renderDay(list) : selectedPeriod === 'month' ? renderMonth(list) : renderYear(list);
    if (window.lucide) lucide.createIcons();
  }
  document.querySelectorAll('.period-tab').forEach(function (tab) {
    tab.addEventListener('click', function () { selectedPeriod = tab.dataset.period; render(); });
  });
  document.getElementById('period-prev').addEventListener('click', function () {
    if (selectedPeriod === 'day') cursor.setDate(cursor.getDate() - 1);
    else if (selectedPeriod === 'month') cursor.setMonth(cursor.getMonth() - 1);
    else cursor.setFullYear(cursor.getFullYear() - 1);
    render();
  });
  document.getElementById('period-next').addEventListener('click', function () {
    if (selectedPeriod === 'day') cursor.setDate(cursor.getDate() + 1);
    else if (selectedPeriod === 'month') cursor.setMonth(cursor.getMonth() + 1);
    else cursor.setFullYear(cursor.getFullYear() + 1);
    render();
  });
  visual.addEventListener('click', function (event) {
    var toggle = event.target.closest('#toggle-month-view');
    if (toggle) { visual.dataset.view = visual.dataset.view === 'collage' ? 'calendar' : 'collage'; render(); return; }
    var dayButton = event.target.closest('[data-date]');
    if (dayButton) { cursor = new Date(dayButton.dataset.date + 'T00:00:00'); selectedPeriod = 'day'; render(); return; }
    var monthButton = event.target.closest('[data-month]');
    if (monthButton) { cursor = new Date(cursor.getFullYear(), Number(monthButton.dataset.month), 1); selectedPeriod = 'month'; visual.dataset.view = 'calendar'; render(); }
  });

  var user = Store.getUser();
  var hour = new Date().getHours();
  var greeting = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  document.getElementById('greeting').textContent = greeting + ', ' + (user.name || 'coffee lover').split(' ')[0] + ' — explore your coffee story.';
  render();
})();
