/* auth.js — login / register (front-end demo, session in localStorage) */
(function () {
  var err = document.getElementById('auth-error');

  function showError(msg) {
    err.textContent = msg;
    err.classList.add('show');
  }
  function clearError() { err.classList.remove('show'); }

  function switchTab(which) {
    var isLogin = which === 'login';
    document.getElementById('tab-login').classList.toggle('active', isLogin);
    document.getElementById('tab-register').classList.toggle('active', !isLogin);
    document.getElementById('form-login').classList.toggle('active', isLogin);
    document.getElementById('form-register').classList.toggle('active', !isLogin);
    clearError();
  }

  document.getElementById('tab-login').addEventListener('click', function () { switchTab('login'); });
  document.getElementById('tab-register').addEventListener('click', function () { switchTab('register'); });

  document.getElementById('form-login').addEventListener('submit', function (e) {
    e.preventDefault();
    var email = document.getElementById('login-email').value.trim();
    var pass = document.getElementById('login-password').value;
    if (!email || email.indexOf('@') < 1) { showError('Please enter a valid email address.'); return; }
    if (pass.length < 4) { showError('Password must be at least 4 characters.'); return; }
    Store.setSession(email);
    window.location.href = 'dashboard.html';
  });

  document.getElementById('form-register').addEventListener('submit', function (e) {
    e.preventDefault();
    var name = document.getElementById('reg-name').value.trim();
    var email = document.getElementById('reg-email').value.trim();
    var pass = document.getElementById('reg-password').value;
    if (name.length < 2) { showError('Please enter your name.'); return; }
    if (!email || email.indexOf('@') < 1) { showError('Please enter a valid email address.'); return; }
    if (pass.length < 4) { showError('Password must be at least 4 characters.'); return; }
    Store.setUser({ name: name, email: email });
    Store.setSession(email);
    window.location.href = 'dashboard.html';
  });
})();
