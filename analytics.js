/* analytics.js — spending breakdown + budget settings */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('analytics');
  lucide.createIcons();

  var now = new Date();
  var list = Store.monthPurchases(now.getFullYear(), now.getMonth());
  var t = Store.totals(list);

  /* KPIs */
  var avg = t.cups ? t.spent / t.cups : 0;
  var dayOfMonth = now.getDate();
  var perWeek = t.cups / Math.max(Math.ceil(dayOfMonth / 7), 1);
  var projection = dayOfMonth > 0 ? (t.spent / dayOfMonth) * new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate() : 0;

  document.getElementById('a-avg').textContent = Store.money(avg);
  document.getElementById('a-perweek').textContent = perWeek.toFixed(1);
  document.getElementById('a-projection').textContent = Store.money(projection);

  /* Charts */
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
  Chart.defaults.color = '#6B7A99';
  var palette = ['#1A2B49', '#D4A373', '#2F9461', '#C6453D', '#6B7A99', '#E0A82E'];

  var drinkNames = [], drinkSpend = [];
  var spendByDrink = {};
  list.forEach(function (p) { spendByDrink[p.drink] = (spendByDrink[p.drink] || 0) + p.price; });
  for (var k in spendByDrink) { drinkNames.push(k); drinkSpend.push(Number(spendByDrink[k].toFixed(2))); }

  new Chart(document.getElementById('chart-spend-drink'), {
    type: 'bar',
    data: {
      labels: drinkNames.length ? drinkNames : ['No data'],
      datasets: [{ label: 'RM', data: drinkSpend.length ? drinkSpend : [0], backgroundColor: palette[1], borderRadius: 8 }]
    },
    options: {
      indexAxis: 'y', responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { x: { beginAtZero: true, grid: { color: '#EEF0F4' } }, y: { grid: { display: false } } }
    }
  });

  var days = {};
  list.forEach(function (p) { days[p.date] = (days[p.date] || 0) + p.price; });
  var dayLabels = [], dayData = [];
  for (var d = 1; d <= new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate(); d++) {
    var key = now.getFullYear() + '-' + String(now.getMonth() + 1).padStart(2, '0') + '-' + String(d).padStart(2, '0');
    dayLabels.push(d);
    dayData.push(days[key] ? Number(days[key].toFixed(2)) : 0);
  }

  new Chart(document.getElementById('chart-daily'), {
    type: 'line',
    data: {
      labels: dayLabels,
      datasets: [{
        label: 'RM', data: dayData, borderColor: '#1A2B49',
        backgroundColor: 'rgba(212,163,115,0.25)', fill: true,
        tension: 0.35, pointRadius: 2, pointBackgroundColor: '#D4A373'
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, grid: { color: '#EEF0F4' } }, x: { grid: { display: false } } }
    }
  });

  /* Category table */
  var totalSpent = t.spent || 1;
  document.getElementById('cat-body').innerHTML = Object.keys(t.byCategory).map(function (cat) {
    var cups = t.byCategory[cat];
    var spent = list.filter(function (p) { return p.category === cat; }).reduce(function (s, p) { return s + p.price; }, 0);
    var share = Math.round((spent / totalSpent) * 100);
    return '<tr><td><span class="badge">' + cat + '</span></td><td>' + cups + '</td><td style="font-weight:800;">' + Store.money(spent) + '</td>' +
      '<td style="min-width:140px;"><div class="progress-track" style="height:8px; margin:0; background:var(--cream);">' +
      '<div class="progress-fill" style="width:' + share + '%;"></div></div><small style="color:var(--muted); font-weight:700;">' + share + '%</small></td></tr>';
  }).join('') || '<tr class="empty-row"><td colspan="4">No purchases logged this month yet.</td></tr>';

  /* Budget settings form */
  var budgetEl = document.getElementById('s-budget');
  var thresholdEl = document.getElementById('s-threshold');
  budgetEl.value = Store.getBudget();
  thresholdEl.value = String(Store.getThreshold());

  document.getElementById('budget-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var b = parseFloat(budgetEl.value);
    if (isNaN(b) || b < 10) { App.toast('Budget must be at least RM 10.', 'error'); return; }
    Store.setBudget(b);
    Store.setThreshold(parseInt(thresholdEl.value, 10));
    App.toast('Budget settings saved.');
  });

  lucide.createIcons();
})();
