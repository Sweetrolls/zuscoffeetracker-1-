/* history.js — period-filtered purchase history with edit and delete modals */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');
  lucide.createIcons();

  var Period = {
    filter: function (purchases, mode, cursor) {
      return purchases.filter(function (purchase) {
        if (!purchase.date) return false;
        var date = new Date(purchase.date + 'T00:00:00');
        if (isNaN(date.getTime())) return false;

        if (mode === 'day') {
          return date.getFullYear() === cursor.getFullYear() &&
            date.getMonth() === cursor.getMonth() &&
            date.getDate() === cursor.getDate();
        }
        if (mode === 'week') {
          var start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
          start.setDate(start.getDate() - start.getDay());
          start.setHours(0, 0, 0, 0);
          var end = new Date(start);
          end.setDate(end.getDate() + 7);
          return date >= start && date < end;
        }
        if (mode === 'year') return date.getFullYear() === cursor.getFullYear();
        return date.getFullYear() === cursor.getFullYear() && date.getMonth() === cursor.getMonth();
      });
    },
    label: function (mode, cursor) {
      var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
      if (mode === 'day') return cursor.getDate() + ' ' + months[cursor.getMonth()] + ' ' + cursor.getFullYear();
      if (mode === 'week') {
        var start = new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate());
        start.setDate(start.getDate() - start.getDay());
        var end = new Date(start); end.setDate(end.getDate() + 6);
        return start.getDate() + '–' + end.getDate() + ' ' + months[end.getMonth()] + ' ' + end.getFullYear();
      }
      if (mode === 'year') return String(cursor.getFullYear());
      return months[cursor.getMonth()] + ' ' + cursor.getFullYear();
    },
    shift: function (cursor, mode, amount) {
      if (mode === 'day') return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + amount);
      if (mode === 'week') return new Date(cursor.getFullYear(), cursor.getMonth(), cursor.getDate() + amount * 7);
      if (mode === 'year') return new Date(cursor.getFullYear() + amount, 0, 1);
      return new Date(cursor.getFullYear(), cursor.getMonth() + amount, 1);
    }
  };

  var mode = 'month';
  var cursor = new Date();
  var fallbackImage = 'IMS566/ZUS%20IMAGE/images_(2).jpg';
  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  var periodLabel = document.getElementById('history-period-label');
  var summaryLabel = document.getElementById('history-summary-label');
  var totalCupsEl = document.getElementById('history-total-cups');
  var totalSpendEl = document.getElementById('history-total-spend');
  var editBackdrop = document.getElementById('edit-backdrop');
  var delBackdrop = document.getElementById('del-backdrop');
  var editingId = null;

  function escapeHTML(value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char];
    });
  }

  function imgUrl(drinkName) {
    var item = Store.MENU.find(function (menuItem) { return menuItem.name === drinkName; });
    return item && item.image ? item.image : fallbackImage;
  }

  function periodRows() {
    var query = searchEl.value.trim().toLowerCase();
    return Period.filter(Store.getPurchases(), mode, cursor).filter(function (purchase) {
      if (catEl.value && purchase.category !== catEl.value) return false;
      if (query && (purchase.drink + ' ' + (purchase.notes || '')).toLowerCase().indexOf(query) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function renderSummary() {
    var selected = Period.filter(Store.getPurchases(), mode, cursor);
    var totalSpend = selected.reduce(function (sum, purchase) { return sum + Number(purchase.price || 0); }, 0);
    var label = Period.label(mode, cursor);
    periodLabel.textContent = label;
    summaryLabel.textContent = label;
    totalCupsEl.textContent = selected.length;
    totalSpendEl.textContent = Store.money(totalSpend);
    document.querySelectorAll('#history-period-tabs .period-tab').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.period === mode);
    });
  }

  function render() {
    renderSummary();
    var rows = periodRows();
    if (!rows.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No purchases match this period and your current filters.</td></tr>';
      lucide.createIcons();
      return;
    }
    body.innerHTML = rows.map(function (purchase) {
      var time = purchase.time ? escapeHTML(purchase.time) : 'Time not recorded';
      var serve = purchase.temperature || purchase.size || 'Regular';
      return '<tr data-id="' + escapeHTML(purchase.id) + '">' +
        '<td><div class="drink-cell"><img class="drink-thumb" src="' + imgUrl(purchase.drink) + '" alt="' + escapeHTML(purchase.drink) + '" onerror="this.onerror=null;this.src=\'' + fallbackImage + '\';" /><strong>' + escapeHTML(purchase.drink) + '</strong></div></td>' +
        '<td><span class="badge">' + escapeHTML(purchase.category || 'Coffee') + '</span></td>' +
        '<td><div class="history-date">' + escapeHTML(Store.fmtDate(purchase.date)) + '<small>' + time + '</small></div></td>' +
        '<td><span class="size-pill">' + escapeHTML(serve) + '</span></td>' +
        '<td style="font-weight:800;">' + Store.money(purchase.price) + '</td>' +
        '<td style="color:var(--muted); max-width:220px;">' + escapeHTML(purchase.notes || '—') + '</td>' +
        '<td><div class="row-actions" style="justify-content:flex-end;">' +
        '<button class="icon-btn edit" title="Edit" data-act="edit"><i data-lucide="pencil"></i></button>' +
        '<button class="icon-btn del" title="Delete" data-act="del"><i data-lucide="trash-2"></i></button>' +
        '</div></td></tr>';
    }).join('');
    lucide.createIcons();
  }

  document.getElementById('history-period-tabs').addEventListener('click', function (event) {
    var tab = event.target.closest('.period-tab');
    if (!tab) return;
    mode = tab.dataset.period;
    if (mode === 'month') cursor = new Date(cursor.getFullYear(), cursor.getMonth(), 1);
    if (mode === 'year') cursor = new Date(cursor.getFullYear(), 0, 1);
    render();
  });
  document.getElementById('history-period-prev').addEventListener('click', function () { cursor = Period.shift(cursor, mode, -1); render(); });
  document.getElementById('history-period-next').addEventListener('click', function () { cursor = Period.shift(cursor, mode, 1); render(); });
  document.getElementById('history-period-today').addEventListener('click', function () { cursor = new Date(); render(); });
  searchEl.addEventListener('input', render);
  catEl.addEventListener('change', render);

  body.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (!button) return;
    var id = button.closest('tr').dataset.id;
    var purchase = Store.getPurchases().find(function (item) { return item.id === id; });
    if (!purchase) return;

    if (button.dataset.act === 'edit') {
      editingId = id;
      document.getElementById('e-drink').value = purchase.drink;
      document.getElementById('e-category').value = purchase.category;
      document.getElementById('e-size').value = purchase.size || purchase.temperature || 'Regular';
      document.getElementById('e-price').value = Number(purchase.price).toFixed(2);
      document.getElementById('e-date').value = purchase.date;
      document.getElementById('e-notes').value = purchase.notes || '';
      editBackdrop.style.display = 'grid';
    } else {
      editingId = id;
      document.getElementById('del-msg').textContent = '"' + purchase.drink + '" (' + Store.fmtDate(purchase.date) + ') will be permanently removed from your history.';
      delBackdrop.style.display = 'grid';
    }
  });

  document.getElementById('edit-cancel').addEventListener('click', function () { editBackdrop.style.display = 'none'; });
  document.getElementById('edit-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var price = parseFloat(document.getElementById('e-price').value);
    if (isNaN(price) || price < 0) { App.toast('Please enter a valid price.', 'error'); return; }
    var original = Store.getPurchases().find(function (item) { return item.id === editingId; }) || {};
    Store.updatePurchase(editingId, Object.assign({}, original, {
      drink: document.getElementById('e-drink').value.trim() || 'Drink',
      category: document.getElementById('e-category').value.trim() || 'Coffee',
      size: document.getElementById('e-size').value,
      price: price,
      date: document.getElementById('e-date').value,
      notes: document.getElementById('e-notes').value.trim()
    }));
    editBackdrop.style.display = 'none';
    render();
    App.toast('Purchase updated.');
  });

  document.getElementById('del-cancel').addEventListener('click', function () { delBackdrop.style.display = 'none'; });
  document.getElementById('del-confirm').addEventListener('click', function () {
    Store.deletePurchase(editingId);
    delBackdrop.style.display = 'none';
    render();
    App.toast('Purchase deleted.');
  });

  render();
})();
