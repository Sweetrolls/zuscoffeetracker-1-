/* ============================================================
   app.js — Shared shell: navbar, active link, guard, toast
   ============================================================ */

var App = (function () {

  function navbarHTML(active) {
    var links = [
      ['dashboard.html', 'dashboard', 'Dashboard'],
      ['add.html', 'add', 'Add Purchase'],
      ['history.html', 'history', 'History'],
      ['analytics.html', 'analytics', 'Analytics'],
      ['report.html', 'report', 'Report'],
      ['profile.html', 'profile', 'Profile']
    ];
    var items = links.map(function (l) {
      return '<a href="' + l[0] + '" class="nav-link' + (l[1] === active ? ' active' : '') + '">' + l[2] + '</a>';
    }).join('');
    return '' +
      '<nav class="topbar">' +
      '  <div class="topbar-inner">' +
      '    <a class="brand" href="dashboard.html">' +
      '      <span class="brand-badge logo-badge"><img src="IMS566/ZUS IMAGE/images (1).jpg" alt="ZUS Coffee logo" /></span>' +
      '      <span class="brand-text">ZUS <em>Tracker</em></span>' +
      '    </a>' +
      '    <div class="nav-links">' + items + '</div>' +
      '    <div class="topbar-right">' +
      '      <a class="avatar-link" href="profile.html" title="Profile">' +
      '        <img id="nav-avatar" alt="Profile avatar" />' +
      '      </a>' +
      '      <button class="icon-btn" id="logout-btn" title="Log out"><i data-lucide="log-out"></i></button>' +
      '      <button class="icon-btn menu-toggle" id="menu-toggle" title="Menu"><i data-lucide="menu"></i></button>' +
      '    </div>' +
      '  </div>' +
      '  <div class="mobile-nav" id="mobile-nav">' + items + '</div>' +
      '</nav>';
  }

  function initShell(active) {
    var host = document.getElementById('navbar-host');
    if (host) host.innerHTML = navbarHTML(active);

    var user = Store.getUser();
    var av = document.getElementById('nav-avatar');
    if (av && user) av.src = user.avatar;

    var out = document.getElementById('logout-btn');
    if (out) {
      out.addEventListener('click', function () {
        Store.clearSession();
        window.location.replace('index.html');
      });
    }

    var toggle = document.getElementById('menu-toggle');
    var mobile = document.getElementById('mobile-nav');
    if (toggle && mobile) {
      toggle.addEventListener('click', function () {
        mobile.classList.toggle('open');
      });
    }
  }

  function toast(msg, type) {
    var el = document.createElement('div');
    el.className = 'toast ' + (type || 'success');
    var icon = type === 'error'
      ? '<i data-lucide="alert-triangle"></i>'
      : type === 'warn' ? '<i data-lucide="alert-circle"></i>'
      : '<i data-lucide="check-circle"></i>';
    el.innerHTML = icon + '<span>' + msg + '</span>';
    document.body.appendChild(el);
    lucide.createIcons();
    requestAnimationFrame(function () { el.classList.add('show'); });
    setTimeout(function () {
      el.classList.remove('show');
      setTimeout(function () { el.remove(); }, 400);
    }, 3200);
  }

  return { initShell: initShell, toast: toast };
})();
