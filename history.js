/* history.js — searchable / filterable table with edit & delete modals */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('history');

  var body = document.getElementById('history-body');
  var searchEl = document.getElementById('search');
  var catEl = document.getElementById('filter-category');
  var monthEl = document.getElementById('filter-month');

  /* Month options from actual data */
  (function fillMonths() {
    var seen = {};
    Store.getPurchases().forEach(function (p) {
      var key = p.date.slice(0, 7);
      if (!seen[key]) {
        seen[key] = true;
        var d = new Date(key + '-01T00:00:00');
        var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
        var opt = document.createElement('option');
        opt.value = key;
        opt.textContent = months[d.getMonth()] + ' ' + d.getFullYear();
        monthEl.appendChild(opt);
      }
    });
  })();

  function imgUrl(drinkName) {
    for (var i = 0; i < Store.MENU.length; i++) {
      if (Store.MENU[i].name === drinkName) return Store.MENU[i].image;
    }
    return 'https://images.pexels.com/photos/2638020/pexels-photo-2638020.jpeg?auto=compress&cs=tinysrgb&w=120';
  }

  function filtered() {
    var q = searchEl.value.trim().toLowerCase();
    return Store.getPurchases().filter(function (p) {
      if (catEl.value && p.category !== catEl.value) return false;
      if (monthEl.value && p.date.slice(0, 7) !== monthEl.value) return false;
      if (q && (p.drink + ' ' + (p.notes || '')).toLowerCase().indexOf(q) < 0) return false;
      return true;
    });
  }

  function render() {
    var rows = filtered();
    if (!rows.length) {
      body.innerHTML = '<tr class="empty-row"><td colspan="7">No purchases match your filters. Log your first ZUS cup!</td></tr>';
      lucide.createIcons();
      return;
    }
    body.innerHTML = rows.map(function (p) {
      return '<tr data-id="' + p.id + '">' +
        '<td><div class="drink-cell"><img class="drink-thumb" src="' + imgUrl(p.drink) + '" alt="" onerror="this.style.visibility=\'hidden\'" />' + p.drink + '</div></td>' +
        '<td><span class="badge">' + p.category + '</span></td>' +
        '<td><span class="size-pill">' + p.size + '</span></td>' +
        '<td style="font-weight:800;">' + Store.money(p.price) + '</td>' +
        '<td>' + Store.fmtDate(p.date) + '</td>' +
        '<td style="color:var(--muted); max-width:220px;">' + (p.notes || '—') + '</td>' +
        '<td><div class="row-actions" style="justify-content:flex-end;">' +
        '<button class="icon-btn edit" title="Edit" data-act="edit"><i data-lucide="pencil"></i></button>' +
        '<button class="icon-btn del" title="Delete" data-act="del"><i data-lucide="trash-2"></i></button>' +
        '</div></td></tr>';
    }).join('');
    lucide.createIcons();
  }

  /* Edit modal */
  var editBackdrop = document.getElementById('edit-backdrop');
  var editingId = null;

  body.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var id = btn.closest('tr').dataset.id;
    var p = Store.getPurchases().find(function (x) { return x.id === id; });
    if (!p) return;

    if (btn.dataset.act === 'edit') {
      editingId = id;
      document.getElementById('e-drink').value = p.drink;
      document.getElementById('e-category').value = p.category;
      document.getElementById('e-size').value = p.size;
      document.getElementById('e-price').value = p.price.toFixed(2);
      document.getElementById('e-date').value = p.date;
      document.getElementById('e-notes').value = p.notes || '';
      editBackdrop.style.display = 'grid';
    } else if (btn.dataset.act === 'del') {
      editingId = id;
      document.getElementById('del-msg').textContent =
        '"' + p.drink + '" (' + Store.fmtDate(p.date) + ') will be permanently removed from your history.';
      document.getElementById('del-backdrop').style.display = 'grid';
    }
  });

  document.getElementById('edit-cancel').addEventListener('click', function () { editBackdrop.style.display = 'none'; });
  document.getElementById('edit-form').addEventListener('submit', function (e) {
    e.preventDefault();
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

  /* Delete modal */
  var delBackdrop = document.getElementById('del-backdrop');
  document.getElementById('del-cancel').addEventListener('click', function () { delBackdrop.style.display = 'none'; });
  document.getElementById('del-confirm').addEventListener('click', function () {
    Store.deletePurchase(editingId);
    delBackdrop.style.display = 'none';
    render();
    App.toast('Purchase deleted.');
  });

  searchEl.addEventListener('input', render);
  catEl.addEventListener('change', render);
  monthEl.addEventListener('change', render);

  render();
  lucide.createIcons();
})();
