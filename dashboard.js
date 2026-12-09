/* dashboard.js — KPIs, budget widget, banners, charts */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('dashboard');
  lucide.createIcons();

  var now = new Date();
  var list = Store.monthPurchases(now.getFullYear(), now.getMonth());
  var t = Store.totals(list);
  var budget = Store.getBudget();
  var threshold = Store.getThreshold();
  var pct = budget > 0 ? (t.spent / budget) * 100 : 0;

  /* Greeting */
  var hour = now.getHours();
  var hello = hour < 12 ? 'Good morning' : hour < 18 ? 'Good afternoon' : 'Good evening';
  document.getElementById('greeting').textContent = hello + ', ' + Store.getUser().name.split(' ')[0] + ' — here is your coffee month so far.';

  /* Hero */
  document.getElementById('hero-stat').textContent = t.cups + (t.cups === 1 ? ' cup' : ' cups') + ' · ' + Store.money(t.spent);
  document.getElementById('hero-caption').textContent = t.fav !== '—'
    ? 'Your go-to this month: ' + t.fav + '. ' + Store.money(Math.max(budget - t.spent, 0)) + ' of budget left.'
    : 'Keep logging your cups to see your month take shape.';

  /* KPIs */
  document.getElementById('kpi-cups').textContent = t.cups;
  document.getElementById('kpi-spent').textContent = Store.money(t.spent);
  document.getElementById('kpi-remaining').textContent = Store.money(Math.max(budget - t.spent, 0));
  /* Favorite drink highlight */
  var favImg = document.getElementById('kpi-fav-img');
  var favCount = document.getElementById('kpi-fav-count');
  if (t.fav !== '—') {
    var favEntry = Store.MENU.find(function (m) { return m.name === t.fav; });
    if (favEntry && favImg) favImg.src = favEntry.image;
    favCount.textContent = t.byDrink[t.fav] + (t.byDrink[t.fav] === 1 ? ' cup' : ' cups') + ' this month';
  } else {
    favImg.style.display = 'none';
    favCount.style.display = 'none';
  }
  document.getElementById('kpi-fav').textContent = t.fav;

  /* Budget widget */
  document.getElementById('bw-spent').textContent = Store.money(t.spent);
  document.getElementById('bw-budget').textContent = Store.money(budget);
  document.getElementById('bw-pct').textContent = Math.round(pct) + '%';
  var fill = document.getElementById('bw-fill');
  fill.style.width = Math.min(pct, 100) + '%';
  fill.classList.toggle('warn', pct >= threshold && pct < 100);
  fill.classList.toggle('danger', pct >= 100);
  document.getElementById('bw-left').textContent =
    pct >= 100 ? Store.money(t.spent - budget) + ' over budget' : Store.money(budget - t.spent) + ' left';
  var lastDay = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
  document.getElementById('bw-days').textContent = (lastDay - now.getDate()) + ' days left this month';

  /* Alert banners */
  var host = document.getElementById('banner-host');
  if (pct >= 100) {
    host.innerHTML = '<div class="banner danger"><i data-lucide="octagon-alert"></i><span>Budget exceeded! You have spent ' +
      Store.money(t.spent - budget) + ' over your ' + Store.money(budget) + ' monthly limit. Consider pausing those extra cups.</span></div>';
  } else if (pct >= threshold) {
    host.innerHTML = '<div class="banner warn"><i data-lucide="triangle-alert"></i><span>Heads up — you have used ' + Math.round(pct) +
      '% of your monthly budget (' + Store.money(t.spent) + ' of ' + Store.money(budget) + '). Only ' + Store.money(budget - t.spent) + ' left.</span></div>';
  } else {
    host.innerHTML = '<div class="banner okay"><i data-lucide="check-circle"></i><span>Looking good — you have used ' + Math.round(pct) +
      '% of your ' + Store.money(budget) + ' monthly budget.</span></div>';
  }

  /* Weekly trend (weeks 1–5 of the month) */
  var weeks = [0, 0, 0, 0, 0];
  list.forEach(function (p) {
    var day = parseInt(p.date.slice(-2), 10);
    weeks[Math.min(Math.floor((day - 1) / 7), 4)]++;
  });

  var navy = '#1A2B49', gold = '#D4A373', muted = '#6B7A99';
  Chart.defaults.font.family = "'Plus Jakarta Sans', sans-serif";
  Chart.defaults.color = muted;

  new Chart(document.getElementById('chart-trend'), {
    type: 'bar',
    data: {
      labels: ['Week 1', 'Week 2', 'Week 3', 'Week 4', 'Week 5'],
      datasets: [{
        label: 'Cups', data: weeks,
        backgroundColor: gold, hoverBackgroundColor: navy,
        borderRadius: 10, maxBarThickness: 44
      }]
    },
    options: {
      responsive: true, maintainAspectRatio: false,
      plugins: { legend: { display: false } },
      scales: { y: { beginAtZero: true, ticks: { precision: 0 }, grid: { color: '#EEF0F4' } }, x: { grid: { display: false } } }
    }
  });

  /* Category doughnut */
  var catLabels = [], catData = [];
  for (var k in t.byCategory) { catLabels.push(k); catData.push(t.byCategory[k]); }
  var palette = ['#1A2B49', '#D4A373', '#2F9461', '#C6453D', '#6B7A99', '#E0A82E'];

  new Chart(document.getElementById('chart-category'), {
    type: 'doughnut',
    data: {
      labels: catLabels.length ? catLabels : ['No data yet'],
      datasets: [{ data: catData.length ? catData : [1], backgroundColor: catData.length ? palette : ['#E6E4DC'], borderWidth: 0 }]
    },
    options: {
      responsive: true, maintainAspectRatio: false, cutout: '62%',
      plugins: { legend: { position: 'bottom', labels: { usePointStyle: true, padding: 16 } } }
    }
  });

  lucide.createIcons();
})();
