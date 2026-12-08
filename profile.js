/* profile.js — user profile + gamified membership tiers */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('profile');
  lucide.createIcons();

  var TIERS = [
    { id: 'tier-bronze', name: 'Bronze Sipper', cups: 5 },
    { id: 'tier-silver', name: 'Silver Brewer', cups: 15 },
    { id: 'tier-gold', name: 'Gold Coffee Lover', cups: 30 },
    { id: 'tier-platinum', name: 'Platinum CEO', cups: 60 }
  ];

  function render() {
    var user = Store.getUser();
    document.getElementById('p-avatar').src = user.avatar;
    document.getElementById('p-name').textContent = user.name;
    document.getElementById('p-email').textContent = user.email;
    document.getElementById('p-outlet').textContent = user.homeOutlet;
    document.getElementById('p-since').textContent = user.memberSince;

    var total = Store.getPurchases().length;
    document.getElementById('p-total-cups').textContent = total;

    /* Absolute favorite drink badge (all-time most logged drink) */
    var allTime = Store.totals(Store.getPurchases());
    var favEl = document.getElementById('p-fav');
    var favImg = document.getElementById('p-fav-img');
    var favCount = document.getElementById('p-fav-count');
    var favEmpty = document.getElementById('p-fav-empty');
    if (allTime.fav !== '—') {
      var favEntry = Store.MENU.find(function (m) { return m.name === allTime.fav; });
      if (favEntry) favImg.src = favEntry.image;
      favImg.style.display = '';
      favCount.style.display = '';
      favCount.textContent = allTime.byDrink[allTime.fav] + (allTime.byDrink[allTime.fav] === 1 ? ' cup logged' : ' cups logged');
      favEl.textContent = allTime.fav;
      favEmpty.style.display = 'none';
    } else {
      favImg.style.display = 'none';
      favCount.style.display = 'none';
      favEl.textContent = '—';
      favEmpty.style.display = 'flex';
    }

    /* Tier states */
    var next = null;
    TIERS.forEach(function (t) {
      var el = document.getElementById(t.id);
      el.classList.toggle('achieved', total >= t.cups);
      el.classList.toggle('locked', total < t.cups);
      if (total < t.cups && !next) next = t;
    });

    /* Milestone track */
    var prev = 0;
    for (var i = 0; i < TIERS.length; i++) {
      if (total < TIERS[i].cups) break;
      prev = TIERS[i].cups;
    }
    var target = next ? next.cups : prev;
    var span = target - prev || 1;
    var progress = Math.min(((total - prev) / span) * 100, 100);
    if (!next) progress = 100;
    document.getElementById('ms-fill').style.width = progress + '%';

    document.getElementById('ms-dots').innerHTML = TIERS.map(function (t) {
      return '<div class="milestone-dot' + (total >= t.cups ? ' hit' : '') + '">' +
        '<span class="dot"></span>' + t.cups + '</div>';
    }).join('');

    document.getElementById('ms-caption').textContent = next
      ? total + ' / ' + next.cups + ' cups — ' + (next.cups - total) + ' more to reach ' + next.name + '!'
      : 'Incredible! You have reached the highest tier — Platinum CEO.';

    /* Prefill form */
    document.getElementById('pf-name').value = user.name;
    document.getElementById('pf-email').value = user.email;
    document.getElementById('pf-outlet').value = user.homeOutlet;
    document.getElementById('pf-avatar').value = user.avatar;
  }

  document.getElementById('profile-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('pf-name').value.trim();
    var email = document.getElementById('pf-email').value.trim();
    var avatar = document.getElementById('pf-avatar').value.trim();
    if (name.length < 2) { App.toast('Please enter your name.', 'error'); return; }
    if (email.indexOf('@') < 1) { App.toast('Please enter a valid email.', 'error'); return; }
    Store.setUser({
      name: name,
      email: email,
      homeOutlet: document.getElementById('pf-outlet').value.trim() || '—',
      avatar: avatar || Store.getUser().avatar
    });
    render();
    App.initShell('profile');
    lucide.createIcons();
    App.toast('Profile saved.');
  });

  render();
  lucide.createIcons();
})();
