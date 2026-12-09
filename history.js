/* history.js — period-filtered purchase history with edit & delete actions */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');

  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  var selectedPeriod = 'month';
  var cursor = new Date();
  cursor.setHours(0, 0, 0, 0);
  var label = document.getElementById('period-label');
  var dateFormatter = new Intl.DateTimeFormat('en', { day: 'numeric', month: 'short', year: 'numeric' });
  var monthFormatter = new Intl.DateTimeFormat('en', { month: 'long', year: 'numeric' });
  var fallbackImage = 'IMS566/ZUS%20IMAGE/images_(2).jpg';

  function esc(value) {
    return String(value == null ? '' : value).replace(/[&<>"']/g, function (ch) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[ch];
    });
  }
  function periodPurchases() {
    var all = Store.getPurchases();
    var key = selectedPeriod === 'day' ? cursor.getFullYear() + '-' + String(cursor.getMonth() + 1).padStart(2, '0') + '-' + String(cursor.getDate()).padStart(2, '0') : selectedPeriod === 'month' ? cursor.getFullYear() + '-' + String(cursor.getMonth() + 1).padStart(2, '0') : String(cursor.getFullYear());
    return all.filter(function (p) { return selectedPeriod === 'day' ? p.date === key : p.date.indexOf(key) === 0; });
  }
  function imgUrl(drinkName) {
    var item = Store.MENU.find(function (drink) { return drink.name === drinkName; });
    return item ? item.image : fallbackImage;
  }
  function updatePeriodControls() {
    label.textContent = selectedPeriod === 'day' ? dateFormatter.format(cursor) : selectedPeriod === 'month' ? monthFormatter.format(cursor) : String(cursor.getFullYear());
    document.getElementById('summary-period').textContent = label.textContent;
    document.querySelectorAll('.period-tab').forEach(function (tab) {
      var active = tab.dataset.period === selectedPeriod;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', active ? 'true' : 'false');
    });
  }
  function timeFor(p) { return p.time || p.timeOfDay || p.createdAt || 'Time not recorded'; }
  function render() {
    updatePeriodControls();
    var q = searchEl.value.trim().toLowerCase();
    var rows = periodPurchases().filter(function (p) {
      if (catEl.value && p.category !== catEl.value) return false;
      if (q && (p.drink + ' ' + (p.notes || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    }).sort(function (a, b) { return b.date.localeCompare(a.date); });
    var spent = rows.reduce(function (sum, p) { return sum + (Number(p.price) || 0); }, 0);
    document.getElementById('history-cups').textContent = rows.length;
    document.getElementById('history-spend').textContent = Store.money(spent);
    if (!rows.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No purchases match this period and your search filters.</td></tr>';
      if (window.lucide) lucide.createIcons();
      return;
    }
    body.innerHTML = rows.map(function (p) {
      return '<tr data-id="' + esc(p.id) + '">' +
        '<td><div class="drink-cell"><img class="drink-thumb" src="' + esc(imgUrl(p.drink)) + '" alt="' + esc(p.drink) + '" loading="lazy" onerror="this.onerror=null;this.src=\'' + fallbackImage + '\'" />' + esc(p.drink) + '</div></td>' +
        '<td><span class="badge">' + esc(p.category || 'Coffee') + '</span></td>' +
        '<td><span class="size-pill">' + esc(p.size || 'Regular') + '</span></td>' +
        '<td style="font-weight:800;">' + Store.money(Number(p.price) || 0) + '</td>' +
        '<td>' + esc(Store.fmtDate(p.date)) + '<br><small class="history-time">' + esc(timeFor(p)) + '</small></td>' +
        '<td style="color:var(--muted); max-width:220px;">' + esc(p.notes || '—') + '</td>' +
        '<td><div class="row-actions" style="justify-content:flex-end;"><button class="icon-btn edit" title="Edit" data-act="edit"><i data-lucide="pencil"></i></button><button class="icon-btn del" title="Delete" data-act="del"><i data-lucide="trash-2"></i></button></div></td></tr>';
    }).join('');
    if (window.lucide) lucide.createIcons();
  }

  var editBackdrop = document.getElementById('edit-backdrop');
  var delBackdrop = document.getElementById('del-backdrop');
  var editingId = null;
  body.addEventListener('click', function (event) {
    var button = event.target.closest('[data-act]');
    if (!button) return;
    var id = button.closest('tr').dataset.id;
    var purchase = Store.getPurchases().find(function (entry) { return String(entry.id) === id; });
    if (!purchase) return;
    editingId = id;
    if (button.dataset.act === 'edit') {
      document.getElementById('e-drink').value = purchase.drink;
      document.getElementById('e-category').value = purchase.category || '';
      document.getElementById('e-size').value = purchase.size || 'Regular';
      document.getElementById('e-price').value = Number(purchase.price || 0).toFixed(2);
      document.getElementById('e-date').value = purchase.date;
      document.getElementById('e-notes').value = purchase.notes || '';
      editBackdrop.style.display = 'grid';
    } else {
      document.getElementById('del-msg').textContent = '"' + purchase.drink + '" (' + Store.fmtDate(purchase.date) + ') will be permanently removed from your history.';
      delBackdrop.style.display = 'grid';
    }
  });
  document.getElementById('edit-cancel').addEventListener('click', function () { editBackdrop.style.display = 'none'; });
  document.getElementById('edit-form').addEventListener('submit', function (event) {
    event.preventDefault();
    var price = parseFloat(document.getElementById('e-price').value);
    if (isNaN(price) || price < 0) { App.toast('Please enter a valid price.', 'error'); return; }
    Store.updatePurchase(editingId, {
      drink: document.getElementById('e-drink').value.trim() || 'Drink',
      category: document.getElementById('e-category').value.trim() || 'Coffee',
      size: document.getElementById('e-size').value,
      price: price,
      date: document.getElementById('e-date').value,
      notes: document.getElementById('e-notes').value.trim()
    });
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
  searchEl.addEventListener('input', render);
  catEl.addEventListener('change', render);
  render();
  if (window.lucide) lucide.createIcons();
})();
