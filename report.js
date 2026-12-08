/* report.js — printable monthly summary */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('report');
  lucide.createIcons();

  var monthEl = document.getElementById('report-month');

  /* Month options from data (default: current month) */
  var now = new Date();
  var months = ['January','February','March','April','May','June','July','August','September','October','November','December'];
  var seen = {};
  var keys = [];
  Store.getPurchases().forEach(function (p) {
    var key = p.date.slice(0, 7);
    if (!seen[key]) { seen[key] = true; keys.push(key); }
  });
  var curKey = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0');
  if (!seen[curKey]) { keys.push(curKey); seen[curKey] = true; }
  keys.sort().reverse();
  monthEl.innerHTML = keys.map(function (key) {
    var d = new Date(key + '-01T00:00:00');
    return '<option value="' + key + '"' + (key === curKey ? ' selected' : '') + '>' + months[d.getMonth()] + ' ' + d.getFullYear() + '</option>';
  }).join('');

  function render() {
    var key = monthEl.value;
    var year = parseInt(key.slice(0, 4), 10);
    var month = parseInt(key.slice(5, 7), 10) - 1;
    var list = Store.monthPurchases(year, month);
    var t = Store.totals(list);
    var budget = Store.getBudget();
    var pct = budget > 0 ? (t.spent / budget) * 100 : 0;

    document.getElementById('r-month').textContent =
      months[month] + ' ' + year;
    document.getElementById('r-generated').textContent =
      'Generated ' + Store.fmtDate(now.toISOString().slice(0, 10));
    document.getElementById('r-cups').textContent = t.cups;
    document.getElementById('r-spent').textContent = Store.money(t.spent);
    document.getElementById('r-budget').textContent = Store.money(budget);
    var status = document.getElementById('r-status');
    if (pct > 100) { status.textContent = 'Over by ' + Store.money(t.spent - budget); status.style.color = 'var(--danger)'; }
    else { status.textContent = 'Within budget (' + Math.round(pct) + '%)'; status.style.color = 'var(--success)'; }

    var spendByDrink = {};
    list.forEach(function (p) { spendByDrink[p.drink] = (spendByDrink[p.drink] || 0) + p.price; });
    document.getElementById('r-drinks').innerHTML = Object.keys(spendByDrink).map(function (name) {
      var cups = t.byDrink[name];
      return '<tr><td style="font-weight:700;">' + name + '</td><td>' + cups + '</td><td>' + Store.money(spendByDrink[name]) + '</td><td>' + Store.money(spendByDrink[name] / cups) + '</td></tr>';
    }).join('') || '<tr class="empty-row"><td colspan="4">No purchases this month.</td></tr>';

    document.getElementById('r-log').innerHTML = list.slice().sort(function (a, b) { return a.date < b.date ? -1 : 1; }).map(function (p) {
      return '<tr><td>' + Store.fmtDate(p.date) + '</td><td style="font-weight:700;">' + p.drink + '</td><td>' + p.size + '</td><td>' + Store.money(p.price) + '</td></tr>';
    }).join('') || '<tr class="empty-row"><td colspan="4">No purchases this month.</td></tr>';
  }

  monthEl.addEventListener('change', render);
  document.getElementById('btn-print').addEventListener('click', function () { window.print(); });

  render();
  lucide.createIcons();
})();
