/* history.js — period-filtered purchase history, calendar and collage */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');

  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  var periodTabs = document.getElementById('period-tabs');
  var periodLabelEl = document.getElementById('period-label');
  var periodPrev = document.getElementById('period-prev');
  var periodNext = document.getElementById('period-next');
  var subviewRow = document.getElementById('history-subview-row');
  var visual = document.getElementById('history-visual');
  var cupsEl = document.getElementById('history-cups');
  var spendEl = document.getElementById('history-spend');
  var averageEl = document.getElementById('history-daily-average');

  var editBackdrop = document.getElementById('edit-backdrop');
  var delBackdrop = document.getElementById('del-backdrop');
  var editForm = document.getElementById('edit-form');
  var editDrink = document.getElementById('edit-drink');
  var editCategory = document.getElementById('edit-category');
  var editSize = document.getElementById('edit-size');
  var editPrice = document.getElementById('edit-price');
  var editDate = document.getElementById('edit-date');
  var editNotes = document.getElementById('edit-notes');

  var period = 'month';
  var subview = 'calendar';
  var anchor = new Date();
  anchor.setHours(0, 0, 0, 0);
  var editingId = null;
  var deletingId = null;

  var FALLBACK_IMAGE = 'IMS566/ZUS%20IMAGE/images_(2).jpg';

  function pad(n) {
    return String(n).padStart(2, '0');
  }

  function dateKey(d) {
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function dateFromPurchase(p) {
    if (!p || !p.date) return null;
    var d = new Date(p.date + 'T00:00:00');
    return isNaN(d.getTime()) ? null : d;
  }

  function imgFor(p) {
    var menu = Array.isArray(Store.MENU) ? Store.MENU : [];
    var item = menu.find(function (x) {
      return x.name === p.drink;
    });
    return item && item.image ? item.image : FALLBACK_IMAGE;
  }

  function safeText(value) {
    return String(value || '').replace(/[&<>"']/g, function (char) {
      return {
        '&': '&amp;',
        '<': '&lt;',
        '>': '&gt;',
        '"': '&quot;',
        "'": '&#039;'
      }[char];
    });
  }

  function periodLabel() {
    if (period === 'day') {
      return anchor.toLocaleDateString('en-MY', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      });
    }
    if (period === 'year') return String(anchor.getFullYear());
    return anchor.toLocaleDateString('en-MY', {
      month: 'short',
      year: 'numeric'
    });
  }

  function inPeriod(p) {
    var d = dateFromPurchase(p);
    if (!d) return false;

    if (period === 'day') return dateKey(d) === dateKey(anchor);
    if (period === 'year') return d.getFullYear() === anchor.getFullYear();

    return d.getFullYear() === anchor.getFullYear() &&
      d.getMonth() === anchor.getMonth();
  }

  function selectedPurchases() {
    return Store.getPurchases().filter(inPeriod);
  }

  function filteredPurchases() {
    var q = searchEl ? searchEl.value.trim().toLowerCase() : '';
    return selectedPurchases().filter(function (p) {
      var text = [p.drink, p.notes, p.category].join(' ').toLowerCase();
      var categoryMatches = !catEl || !catEl.value || p.category === catEl.value;
      var searchMatches = !q || text.indexOf(q) !== -1;
      return categoryMatches && searchMatches;
    });
  }

  function totalPrice(rows) {
    return rows.reduce(function (sum, p) {
      return sum + Number(p.price || 0);
    }, 0);
  }

  function dividerDays() {
    if (period === 'day') return 1;
    if (period === 'year') return 365 + (new Date(anchor.getFullYear(), 1, 29).getMonth() === 1 ? 1 : 0);
    return new Date(anchor.getFullYear(), anchor.getMonth() + 1, 0).getDate();
  }

  function createSticker(p, className) {
    var img = document.createElement('img');
    img.className = className;
    img.src = imgFor(p);
    img.alt = p.drink || 'Coffee';
    img.title = p.drink || 'Coffee';
    img.loading = 'lazy';
    img.onerror = function () {
      this.onerror = null;
      this.src = FALLBACK_IMAGE;
    };
    return img;
  }

  function renderCalendar(rows) {
    var year = anchor.getFullYear();
    var month = anchor.getMonth();
    var firstDayOffset = (new Date(year, month, 1).getDay() + 6) % 7;
    var daysInMonth = new Date(year, month + 1, 0).getDate();

    var byDay = {};
    rows.forEach(function (p) {
      var d = dateFromPurchase(p);
      if (!d) return;
      if (!byDay[d.getDate()]) byDay[d.getDate()] = [];
      byDay[d.getDate()].push(p);
    });

    var grid = document.createElement('div');
    grid.className = 'history-calendar-grid';

    ['M', 'T', 'W', 'T', 'F', 'S', 'S'].forEach(function (label) {
      var weekday = document.createElement('div');
      weekday.className = 'history-weekday';
      weekday.textContent = label;
      grid.appendChild(weekday);
    });

    for (var i = 0; i < firstDayOffset; i++) {
      var blank = document.createElement('div');
      blank.className = 'history-calendar-cell is-blank';
      grid.appendChild(blank);
    }

    for (var day = 1; day <= daysInMonth; day++) {
      var cell = document.createElement('div');
      var drinks = byDay[day] || [];

      if (!drinks.length) {
        cell.className = 'history-calendar-cell is-empty';
        var emptyNumber = document.createElement('span');
        emptyNumber.className = 'history-day-number';
        emptyNumber.textContent = day;
        cell.appendChild(emptyNumber);
      } else {
        cell.className = 'history-calendar-cell has-drinks';
        cell.title = drinks.map(function (p) { return p.drink || 'Coffee'; }).join(', ');
        cell.setAttribute(
          'aria-label',
          day + ': ' + drinks.length + (drinks.length === 1 ? ' cup' : ' cups')
        );

        var stack = document.createElement('div');
        stack.className = 'calendar-sticker-stack';

        drinks.slice(0, 3).forEach(function (p) {
          stack.appendChild(createSticker(p, 'calendar-sticker'));
        });
        cell.appendChild(stack);

        if (drinks.length > 1) {
          var badge = document.createElement('span');
          badge.className = 'cup-count-badge';
          badge.textContent = drinks.length;
          cell.appendChild(badge);
        }

        var dayNumber = document.createElement('span');
        dayNumber.className = 'history-day-number';
        dayNumber.textContent = day;
        cell.appendChild(dayNumber);
      }

      grid.appendChild(cell);
    }

    return grid;
  }

  function renderCollage(rows) {
    var collage = document.createElement('div');
    collage.className = 'history-cup-collage';

    if (!rows.length) {
      collage.innerHTML =
        '<p class="history-visual-empty">No cups logged for this month.</p>';
      return collage;
    }

    rows.forEach(function (p) {
      collage.appendChild(createSticker(p, 'collage-sticker'));
    });

    return collage;
  }

  function renderDay(rows) {
    var view = document.createElement('div');
    view.className = 'history-day-view';

    if (!rows.length) {
      view.innerHTML =
        '<p class="history-visual-empty">No cups logged for this day.</p>';
      return view;
    }

    rows.forEach(function (p) {
      var card = document.createElement('article');
      card.className = 'history-day-drink';
      card.appendChild(createSticker(p, 'day-sticker'));

      var info = document.createElement('div');
      info.className = 'history-day-info';

      var name = document.createElement('strong');
      name.textContent = p.drink || 'Coffee';

      var meta = document.createElement('span');
      meta.textContent = p.category || 'ZUS Menu';

      info.append(name, meta);

      var price = document.createElement('strong');
      price.className = 'history-day-price';
      price.textContent = 'RM ' + Number(p.price || 0).toFixed(2);

      card.append(info, price);
      view.appendChild(card);
    });

    return view;
  }

  function renderYear(rows) {
    var grid = document.createElement('div');
    grid.className = 'history-year-grid';

    for (var month = 0; month < 12; month++) {
      var monthRows = rows.filter(function (p) {
        var d = dateFromPurchase(p);
        return d && d.getMonth() === month;
      });

      var card = document.createElement('article');
      card.className = 'history-year-card';

      var title = document.createElement('strong');
      title.textContent = new Date(anchor.getFullYear(), month, 1)
        .toLocaleDateString('en-MY', { month: 'short' });

      var count = document.createElement('span');
      count.textContent = monthRows.length +
        (monthRows.length === 1 ? ' cup' : ' cups');

      card.append(title, count);

      if (monthRows.length) {
        card.appendChild(createSticker(monthRows[0], 'year-sticker'));
      }

      grid.appendChild(card);
    }

    return grid;
  }

  function setActiveTabs() {
    periodTabs.querySelectorAll('[data-period]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.period === period);
    });

    subviewRow.querySelectorAll('[data-subview]').forEach(function (button) {
      button.classList.toggle('active', button.dataset.subview === subview);
    });
  }

  function renderList(rows) {
    if (!rows.length) {
      body.innerHTML =
        '<div class="history-empty">No purchases logged for this period. Try another date or log your first cup.</div>';
      return;
    }

    var sorted = rows.slice().sort(function (a, b) {
      var da = dateFromPurchase(a);
      var db = dateFromPurchase(b);
      if (!da) da = new Date(0);
      if (!db) db = new Date(0);
      return db - da;
    });

    body.innerHTML = sorted.map(function (p) {
      var id = safeText(p.id);
      var drink = safeText(p.drink || 'Coffee');
      var category = safeText(p.category || 'ZUS Menu');
      var date = safeText(p.date || '');
      var time = safeText(p.time || p.timeOfDay || '');
      var price = Number(p.price || 0).toFixed(2);

      return '<article class="history-card" data-id="' + id + '">' +
        '<img src="' + imgFor(p) + '" alt="' + drink + '" loading="lazy" ' +
        'onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\'">' +
        '<div class="history-card-info">' +
          '<strong>' + drink + '</strong>' +
          '<span>' + category + ' · ' + date + (time ? ' · ' + time : '') + '</span>' +
        '</div>' +
        '<div class="history-card-actions">' +
          '<strong>RM ' + price + '</strong>' +
          '<button type="button" class="icon-btn" data-act="edit" title="Edit"><i data-lucide="pencil"></i></button>' +
          '<button type="button" class="icon-btn del" data-act="delete" title="Delete"><i data-lucide="trash-2"></i></button>' +
        '</div>' +
      '</article>';
    }).join('');

    if (window.lucide) lucide.createIcons();
  }

  function render() {
    var periodRows = selectedPurchases();
    var filteredRows = filteredPurchases();
    var cups = periodRows.length;
    var spend = totalPrice(periodRows);
    var days = dividerDays();

    periodLabelEl.textContent = periodLabel();
    cupsEl.textContent = String(cups);
    spendEl.textContent = 'RM ' + spend.toFixed(2);
    averageEl
