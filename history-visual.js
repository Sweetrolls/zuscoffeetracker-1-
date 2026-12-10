/* Interactive calendar, collage, day, week, and year views for purchase history. */
(function () {
  if (!Store.requireAuth()) return;

  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var SHORT_MONTHS = MONTHS.map(function (month) { return month.slice(0, 3); });
  var WEEKDAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  var FALLBACK = 'IMS566/ZUS%20IMAGE/images_(2).jpg';
  var mode = 'month';
  var view = 'calendar';
  var cursor = new Date();
  var content = document.getElementById('history-visual-content');
  var title = document.getElementById('history-visual-title');
  var subtitle = document.getElementById('history-visual-subtitle');
  var label = document.getElementById('history-visual-label');
  var viewTabs = document.getElementById('history-view-tabs');

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[char];
    });
  }

  function parseDate(value) {
    if (!/^\d{4}-\d{2}-\d{2}$/.test(String(value || ''))) return null;
    var date = new Date(Number(value.slice(0, 4)), Number(value.slice(5, 7)) - 1, Number(value.slice(8, 10)));
    return isNaN(date.getTime()) ? null : date;
  }

  function iso(date) {
    return date.getFullYear() + '-' + String(date.getMonth() + 1).padStart(2, '0') + '-' + String(date.getDate()).padStart(2, '0');
  }

  function weekStart(date) {
    var start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    start.setDate(start.getDate() - ((start.getDay() + 6) % 7));
    return start;
  }

  function shift(date, period, amount) {
    if (period === 'day') return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount);
    if (period === 'week') return new Date(date.getFullYear(), date.getMonth(), date.getDate() + amount * 7);
    if (period === 'year') return new Date(date.getFullYear() + amount, 0, 1);
    return new Date(date.getFullYear(), date.getMonth() + amount, 1);
  }

  function periodLabel(period, date) {
    if (period === 'day') return date.getDate() + ' ' + MONTHS[date.getMonth()] + ' ' + date.getFullYear();
    if (period === 'week') {
      var start = weekStart(date);
      var end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6);
      return start.getDate() + ' ' + SHORT_MONTHS[start.getMonth()] + ' – ' + end.getDate() + ' ' + SHORT_MONTHS[end.getMonth()] + ' ' + end.getFullYear();
    }
    if (period === 'year') return String(date.getFullYear());
    return MONTHS[date.getMonth()] + ' ' + date.getFullYear();
  }

  function daysInPeriod(period, date) {
    if (period === 'day') return 1;
    if (period === 'week') return 7;
    if (period === 'year') return (new Date(date.getFullYear(), 1, 29).getMonth() === 1) ? 366 : 365;
    return new Date(date.getFullYear(), date.getMonth() + 1, 0).getDate();
  }

  function purchasesForPeriod(period, date) {
    var start = period === 'week' ? weekStart(date) : null;
    var end = start ? new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7) : null;
    return Store.getPurchases().filter(function (purchase) {
      var parsed = parseDate(purchase.date);
      if (!parsed) return false;
      if (period === 'day') return iso(parsed) === iso(date);
      if (period === 'week') return parsed >= start && parsed < end;
      if (period === 'year') return parsed.getFullYear() === date.getFullYear();
      return parsed.getFullYear() === date.getFullYear() && parsed.getMonth() === date.getMonth();
    }).sort(function (a, b) { return String(b.date).localeCompare(String(a.date)); });
  }

  function menuImage(purchase) {
    var menuItem = Store.MENU.find(function (item) { return item.name === purchase.drink; });
    return menuItem && menuItem.image ? menuItem.image : FALLBACK;
  }

  function imageTag(purchase, className) {
    return '<img class="' + className + '" src="' + escapeHTML(menuImage(purchase)) + '" alt="' + escapeHTML(purchase.drink || 'Coffee') + '" onerror="this.onerror=null;this.src=\'' + FALLBACK + '\';">';
  }

  function cupCard(purchase, includeDate) {
    var when = includeDate ? Store.fmtDate(purchase.date) : Store.money(purchase.price);
    return '<article class="history-cup-card">' + imageTag(purchase, 'history-cup-image') +
      '<div class="history-cup-card-info"><strong>' + escapeHTML(purchase.drink || 'Coffee') + '</strong><span>' + escapeHTML(when) + '</span></div></article>';
  }

  function emptyVisual(message) {
    return '<div class="history-visual-empty">' + escapeHTML(message) + '</div>';
  }

  function renderCalendar(list) {
    var year = cursor.getFullYear(), month = cursor.getMonth();
    var grouped = {};
    list.forEach(function (purchase) {
      if (!grouped[purchase.date]) grouped[purchase.date] = [];
      grouped[purchase.date].push(purchase);
    });
    var offset = (new Date(year, month, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();
    var cells = WEEKDAYS.map(function (day) { return '<div class="calendar-weekday">' + day + '</div>'; }).join('');
    for (var i = 0; i < offset; i++) cells += '<div class="calendar-day is-empty" aria-hidden="true"></div>';
    for (var day = 1; day <= daysInMonth; day++) {
      var key = iso(new Date(year, month, day));
      var orders = grouped[key] || [];
      var thumb = orders.length ? imageTag(orders[0], 'calendar-sticker') : '';
      var badge = orders.length > 1 ? '<span class="calendar-count">' + orders.length + '</span>' : '';
      cells += '<button class="calendar-day' + (orders.length ? ' has-cups' : '') + '" data-calendar-date="' + key + '" type="button" aria-label="' + day + ' ' + MONTHS[month] + (orders.length ? ', ' + orders.length + ' cups' : ', no cups') + '">' +
        '<span class="calendar-date' + (!orders.length ? ' muted' : '') + '">' + day + '</span>' +
        (orders.length ? '<span class="calendar-cup-wrap">' + thumb + badge + '</span>' : '<span class="calendar-dot"></span>') + '</button>';
    }
    var totalCells = offset + daysInMonth;
    for (var trailing = totalCells; trailing % 7 !== 0; trailing++) cells += '<div class="calendar-day is-empty" aria-hidden="true"></div>';
    content.innerHTML = '<div class="coffee-calendar">' + cells + '</div>';
    content.querySelectorAll('[data-calendar-date]').forEach(function (button) {
      button.addEventListener('click', function () {
        cursor = parseDate(button.dataset.calendarDate) || cursor;
        mode = 'day';
        render();
      });
    });
  }

  function renderCollage(list) {
    if (!list.length) {
      content.innerHTML = emptyVisual('Your monthly cup collage will appear here as you log orders.');
      return;
    }
    content.innerHTML = '<div class="cup-collage-grid">' + list.map(function (purchase) { return cupCard(purchase, false); }).join('') + '</div>';
  }

  function renderDay(list) {
    title.textContent = 'Daily Cup Details';
    subtitle.textContent = 'Every cup logged on ' + periodLabel('day', cursor) + '.';
    if (!list.length) {
      content.innerHTML = emptyVisual('No drinks were logged on this date.');
      return;
    }
    content.innerHTML = '<div class="cup-day-grid">' + list.map(function (purchase) { return cupCard(purchase, true); }).join('') + '</div>';
  }

  function renderWeek(list) {
    var start = weekStart(cursor);
    var days = [];
    for (var i = 0; i < 7; i++) {
      var date = shift(start, 'day', i);
      var key = iso(date);
      var orders = list.filter(function (purchase) { return purchase.date === key; });
      days.push('<div class="week-day-card' + (orders.length ? ' has-cups' : '') + '">' +
        '<div><strong>' + SHORT_MONTHS[date.getMonth()] + ' ' + date.getDate() + '</strong><span>' + WEEKDAYS[i] + '</span></div>' +
        (orders.length ? imageTag(orders[0], 'week-sticker') + '<b>' + orders.length + (orders.length === 1 ? ' cup' : ' cups') + '</b>' : '<i data-lucide="minus"></i><b>No cups</b>') + '</div>');
    }
    content.innerHTML = '<div class="week-grid">' + days.join('') + '</div>';
  }

  function renderYear(list) {
    var maxCups = 1;
    var months = [];
    for (var month = 0; month < 12; month++) {
      var monthList = list.filter(function (purchase) {
        var date = parseDate(purchase.date);
        return date && date.getMonth() === month;
      });
      var totalSpend = monthList.reduce(function (sum, purchase) { return sum + Number(purchase.price || 0); }, 0);
      maxCups = Math.max(maxCups, monthList.length);
      months.push({ list: monthList, spent: totalSpend, month: month });
    }
    content.innerHTML = '<div class="year-grid">' + months.map(function (item) {
      var percentage = Math.round((item.list.length / maxCups) * 100);
      return '<button class="year-month-card' + (item.list.length ? ' has-cups' : '') + '" data-year-month="' + item.month + '" type="button">' +
        '<span>' + SHORT_MONTHS[item.month] + '</span><strong>' + item.list.length + '</strong><small>cups · ' + Store.money(item.spent) + '</small>' +
        '<span class="year-bar"><i style="width:' + percentage + '%"></i></span></button>';
    }).join('') + '</div>';
    content.querySelectorAll('[data-year-month]').forEach(function (button) {
      button.addEventListener('click', function () {
        cursor = new Date(cursor.getFullYear(), Number(button.dataset.yearMonth), 1);
        mode = 'month';
        view = 'calendar';
        render();
      });
    });
  }

  function render() {
    var list = purchasesForPeriod(mode, cursor);
    label.textContent = periodLabel(mode, cursor);
    document.querySelectorAll('#history-visual-period-tabs button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.period === mode);
    });
    viewTabs.style.display = mode === 'month' ? 'flex' : 'none';
    viewTabs.querySelectorAll('button').forEach(function (button) {
      button.classList.toggle('active', button.dataset.view === view);
    });

    if (mode === 'month') {
      title.textContent = view === 'calendar' ? 'Monthly Coffee Calendar' : 'Monthly Cup Collage';
      subtitle.textContent = view === 'calendar' ? 'Every logged cup, placed on the day you enjoyed it.' : 'All of your cups from this month, together in one view.';
      if (view === 'calendar') renderCalendar(list); else renderCollage(list);
    } else if (mode === 'day') renderDay(list);
    else if (mode === 'week') {
      title.textContent = 'Weekly Cup Flow';
      subtitle.textContent = 'A quick view of your coffee rhythm across this week.';
      renderWeek(list);
    } else {
      title.textContent = 'Year in Cups';
      subtitle.textContent = 'Tap a month to open its coffee calendar.';
      renderYear(list);
    }

    var totalSpend = list.reduce(function (sum, purchase) { return sum + Number(purchase.price || 0); }, 0);
    document.getElementById('history-visual-cups').textContent = list.length;
    document.getElementById('history-visual-spend').textContent = Store.money(totalSpend);
    document.getElementById('history-visual-average').textContent = (list.length / daysInPeriod(mode, cursor)).toFixed(1);
    lucide.createIcons();
  }

  document.getElementById('history-visual-period-tabs').addEventListener('click', function (event) {
    var tab = event.target.closest('button[data-period]');
    if (!tab) return;
    mode = tab.dataset.period;
    if (mode === 'month') cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    if (mode === 'year') cursor = new Date(cursor.getFullYear(), 0, 1);
    view = 'calendar';
    render();
  });
  viewTabs.addEventListener('click', function (event) {
    var tab = event.target.closest('button[data-view]');
    if (!tab) return;
    view = tab.dataset.view;
    render();
  });
  document.getElementById('history-visual-prev').addEventListener('click', function () { cursor = shift(cursor, mode, -1); render(); });
  document.getElementById('history-visual-next').addEventListener('click', function () { cursor = shift(cursor, mode, 1); render(); });
  document.getElementById('history-visual-today').addEventListener('click', function () { cursor = new Date(); render(); });

  render();
})();
