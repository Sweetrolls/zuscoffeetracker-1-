/* history.js — purchase history with period filters and edit/delete actions */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');
  lucide.createIcons();

  var mode = 'month';
  var cursor = new Date();
  var fallbackImage = 'IMS566/ZUS%20IMAGE/images_(2).jpg';
  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  var periodLabel = document.getElementById('period-label');
  var totalCupsEl = document.getElementById('history-cups');
  var totalSpendEl = document.getElementById('history-spend');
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

  function periodStart(date, period) {
    var start = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    if (period === 'month') return new Date(start.getFullYear(), start.getMonth(), 1);
    if (period === 'year') return new Date(start.getFullYear(), 0, 1);
    if (period === 'week') {
      start.setDate(start.getDate() - start.getDay());
    }
    return start;
  }

  function periodFilter(purchases) {
    var start = periodStart(cursor, mode);
    var end = new Date(start);
    if (mode === 'day') end.setDate(end.getDate() + 1);
    if (mode === 'week') end.setDate(end.getDate() + 7);
    if (mode === 'month') end.setMonth(end.getMonth() + 1);
    if (mode === 'year') end.setFullYear(end.getFullYear() + 1);

    return purchases.filter(function (purchase) {
      var date = new Date(purchase.date + 'T00:00:00');
      return date >= start && date < end;
    });
  }

  function periodLabelText() {
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    if (mode === 'day') return Store.fmtDate(cursor.getFullYear() + '-' + String(cursor.getMonth() + 1).padStart(2, '0') + '-' + String(cursor.getDate()).padStart(2, '0'));
    if (mode === 'month') return months[cursor.getMonth()] + ' ' + cursor.getFullYear();
    if (mode === 'year') return String(cursor.getFullYear());
    var start = periodStart(cursor, 'week');
    var end = new Date(start); end.setDate(end.getDate() + 6);
    return Store.fmtDate(start.getFullYear() + '-' + String(start.getMonth() + 1).padStart(2, '0') + '-' + String(start.getDate()).padStart(2, '0')) + ' – ' + Store.fmtDate(end.getFullYear() + '-' + String(end.getMonth() + 1).padStart(2, '0') + '-' + String(end.getDate()).padStart(2, '0'));
  }

  function filteredRows() {
    var query = searchEl.value.trim().toLowerCase();
    return periodFilter(Store.getPurchases()).filter(function (purchase) {
      if (catEl.value && purchase.category !== catEl.value) return false;
      if (query && (purchase.drink + ' ' + (purchase.notes || '')).toLowerCase().indexOf(query) < 0) return false;
      return true;
    }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
  }

  function renderSummary() {
    var selected = periodFilter(Store.getPurchases());
    var totalSpend = selected.reduce(function (sum, purchase) { return sum + Number(purchase.price || 0); }, 0);
    periodLabel.textContent = periodLabelText();
    totalCupsEl.textContent = selected.length;
    totalSpendEl.textContent = Store.money(totalSpend);
    document.querySelectorAll('#period-tabs button').forEach(function (tab) {
      tab.classList.toggle('active', tab.dataset.period === mode);
    });
  }

  function render() {
    renderSummary();
    var rows = filteredRows();
    if (!rows.length) {
      body.innerHTML = '<div class="history-empty">No purchases match this period and your current filters.</div>';
      lucide.createIcons();
      return;
    }
    body.innerHTML = rows.map(function (purchase) {
      var serve = purchase.temperature || purchase.size || 'Regular';
      return '<article class="history-card" data-id="' + escapeHTML(purchase.id) + '">' +
        '<img src="' + escapeHTML(imgUrl(purchase.drink)) + '" alt="' + escapeHTML(purchase.drink) + '" onerror="this.onerror=null;this.src=\'' + fallbackImage + '\';" />' +
        '<div class="history-card-info"><strong>' + escapeHTML(purchase.drink) + '</strong>' +
        '<span>' + escapeHTML(purchase.category || 'Coffee') + ' · ' + escapeHTML(serve) + ' · ' + escapeHTML(Store.fmtDate(purchase.date)) + '</span>' +
        '<span>' + escapeHTML(purchase.notes || '—') + '</span></div>' +
        '<div class="history-card-price">' + Store.money(purchase.price) + '</div>' +
        '<div class="history-card-actions"><button type="button" data-act="edit"><i data-lucide="pencil"></i></button>' +
        '<button type="button" data-act="del"><i data-lucide="trash-2"></i></button></div></article>';
    }).join('');
    lucide.createIcons();
  }

  document.getElementById('period-tabs').addEventListener('click', function (event) {
    var tab = event.target.closest('button[data-period]');
    if (!tab) return;
    mode = tab.dataset.period;
    cursor = new Date();
    render();
  });
  document.getElementById('period-prev').addEventListener('click', function () {
    if (mode === 'day') cursor.setDate(cursor.getDate() - 1);
    if (mode === 'week') cursor.setDate(cursor.getDate() - 7);
    if (mode === 'month') cursor.setMonth(cursor.getMonth() - 1);
    if (mode === 'year') cursor.setFullYear(cursor.getFullYear() - 1);
    render();
  });
  document.getElementById('period-next').addEventListener('click', function () {
    if (mode === 'day') cursor.setDate(cursor.getDate() + 1);
    if (mode === 'week') cursor.setDate(cursor.getDate() + 7);
    if (mode === 'month') cursor.setMonth(cursor.getMonth() + 1);
    if (mode === 'year') cursor.setFullYear(cursor.getFullYear() + 1);
    render();
  });
  searchEl.addEventListener('input', render);
  catEl.addEventListener('change', render);

  body.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (!button) return;
    var id = button.closest('[data-id]').dataset.id;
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
    event.preventEventDefault();
  });

  document.getElementById('del-cancel').addEventListener('click', function () { delBackdrop.style.display = 'none'; });
  document.getElementById('del-confirm').addEventListener('click', function () {
    Store.deletePurchase(editingId);
    delBackdrop.style.display = 'none';
    render();
    App.toast('Purchase deleted.');
  });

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

  render();
})();
