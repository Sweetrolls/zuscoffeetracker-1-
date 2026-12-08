/* ============================================================
   store.js — Data layer for the ZUS Coffee Tracker
   Handles localStorage persistence, seed data and session.
   ============================================================ */

var Store = (function () {
  var KEY_DATA = 'zus_coffee_data_v1';
  var KEY_SESSION = 'zus_session_v1';
  var KEY_MENU_CACHE = 'zus_coffee_menu_latest';

/* ---------- ZUS Coffee menu (prices in RM, organized by category) ---------- */
  var MENU = [
    // --- SIGNATURE ---
    { name: 'Spanish Latte', category: 'Signature', price: 11.20, temperature: ['Hot', 'Iced'],
     beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/spanish_latte.png' },
    { name: 'CEO Latte', category: 'Signature', price: 9.90, temperature: ['Hot', 'Iced'],
     beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/CEO.png' },
    { name: 'Buttercreme Latte', category: 'Signature', price: 11.20, temperature: ['Hot', 'Iced'],
      image: 'IMS566/ZUS%20IMAGE/buttercreme.png' },

   // --- CLASSIC ---
    { name: 'Americano', category: 'Classic', price: 6.90, 
      temperature: ['Hot', 'Iced'], 
      beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/Americano.png' },
    { name: 'Cappuccino', category: 'Classic', price: 10.20, 
      temperature: ['Hot', 'Iced'],
      beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/cappuccino.png' },
    { name: 'Latte', category: 'Classic', price: 16.90, 
      flavours: ['None', 'Caramel', 'Vanilla', 'Hazelnut'],
      beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/iced_latte.png' },
    { name: 'Caramel Macchiato', category: 'Classic', price: 12.90, 
      beans: ['Boss', 'Lydia'],
      image: 'IMS566/ZUS%20IMAGE/caramel_macchiato.png' },

    // --- MATCHA ---
    { name: 'Matcha Latte', category: 'Matcha', price: 12.20, temperature: ['Hot', 'Iced'], 
      image: 'IMS566/ZUS%20IMAGE/Iced_Matcha_Latte.png' },
    { name: 'Strawberry Matcha', category: 'Matcha', price: 14.20, temperature: ['Iced'], 
      image: 'IMS566/ZUS%20IMAGE/Matcha_Strawberry_Latte.png' },
    { name: 'Not Pistachio', category: 'Matcha', price: 13.20, temperature: ['Iced'], 
      image: 'IMS566/ZUS%20IMAGE/Not_Pistachio_Latte.png' },    

    // --- CHOCOLATE ---
    { name: 'Chocolate', category: 'Chocolate', price: 13.90, temperature: ['Hot', 'Iced'],
     flavours: ['None', 'Caramel', 'Vanilla', 'Hazelnut'],
      image: 'IMS566/ZUS%20IMAGE/australian_chocolate.png' },

    // --- FRAPPE ---
    { name: 'Chocolate Frappe', category: 'Frappe', price: 15.90, 
      image: 'IMS566/ZUS%20IMAGE/double_choc_frappe.png' },
    { name: 'Caramel Frappe', category: 'Frappe', price: 15.20, 
      image: 'IMS566/ZUS%20IMAGE/double_choc_frappe.png' }
  ];

  var DEFAULT_USER = {
    name: 'Azra Auni',
    email: 'azraauni@example.com',
    avatar: 'https://images.pexels.com/photos/16160809/pexels-photo-16160809.jpeg?auto=compress&cs=tinysrgb&w=300&h=300&fit=crop',
    memberSince: 'March 2024',
    homeOutlet: 'ZUS Coffee — Uitm Puncak Perdana, Selangor'
  };

  /* ---------- Helpers ---------- */
  function pad(n) { return (n < 10 ? '0' : '') + n; }

  function fmtDate(iso) {
    var d = new Date(iso + 'T00:00:00');
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return d.getDate() + ' ' + months[d.getMonth()] + ' ' + d.getFullYear();
  }

  function money(n) { return 'RM ' + Number(n).toFixed(2); }

  /* ---------- Storage ---------- */
  function syncLatestMenuCache() {
    localStorage.setItem(KEY_MENU_CACHE, JSON.stringify(MENU));
  }

  function load() {
    try {
      syncLatestMenuCache();
      var raw = localStorage.getItem(KEY_DATA);
      if (raw) {
        var data = JSON.parse(raw);
        if (data && Array.isArray(data.purchases)) {
          data.menu = MENU;
          save(data);
          return data;
        }
      }
    } catch (e) { /* corrupted storage — reseed below */ }
    var seeded = seed();
    save(seeded);
    return seeded;
  }

  function save(data) {
    localStorage.setItem(KEY_DATA, JSON.stringify(data));
  }

  /* ---------- Realistic dummy data for the current month ---------- */
  function seed() {
    var now = new Date();
    var y = now.getFullYear();
    var m = now.getMonth();
    var p = function (day, menuIdx, size) {
      return {
        id: 'seed-' + day + '-' + menuIdx,
        drink: MENU[menuIdx].name,
        category: MENU[menuIdx].category,
        size: size,
        price: MENU[menuIdx].price,
        date: y + '-' + pad(m + 1) + '-' + pad(day),
        notes: ''
      };
    };
    var lastDay = Math.min(new Date(y, m + 1, 0).getDate(), 26);
    var purchases = [
      p(2, 0, 'Medium'), p(4, 4, 'Regular'), p(5, 1, 'Large'), p(8, 6, 'Medium'),
      p(9, 0, 'Small'), p(11, 2, 'Medium'), p(12, 3, 'Medium'), p(14, 5, 'Regular'),
      p(15, 1, 'Medium'), p(17, 7, 'Small'), p(18, 0, 'Large'), p(19, 8, 'Medium'),
      p(21, 6, 'Large'), p(22, 4, 'Regular'), p(24, 0, 'Medium'), p(25, 1, 'Small')
    ].filter(function (item) { var day = parseInt(item.date.slice(-2), 10); return day <= lastDay; });

    return {
      budget: 100,
      threshold: 80,
      user: DEFAULT_USER,
      purchases: purchases,
      menu: MENU
    };
  }

  /* ---------- Session (front-end demo auth) ---------- */
  function setSession(email) {
    localStorage.setItem(KEY_SESSION, email || 'demo@zus.com');
  }
  function getSession() { return localStorage.getItem(KEY_SESSION); }
  function clearSession() { localStorage.removeItem(KEY_SESSION); }

  function requireAuth() {
    if (!getSession()) {
      window.location.replace('index.html');
      return false;
    }
    return true;
  }

  /* ---------- Public API ---------- */
  return {
    MENU: MENU,
    fmtDate: fmtDate,
    money: money,
    load: load,
    save: save,

    getPurchases: function () { return load().purchases; },
    addPurchase: function (entry) {
      var d = load();
      entry.id = 'p-' + Date.now();
      d.purchases.unshift(entry);
      save(d);
      return entry;
    },
    updatePurchase: function (id, entry) {
      var d = load();
      for (var i = 0; i < d.purchases.length; i++) {
        if (d.purchases[i].id === id) { d.purchases[i] = Object.assign({ id: id }, entry); break; }
      }
      save(d);
    },
    deletePurchase: function (id) {
      var d = load();
      d.purchases = d.purchases.filter(function (p) { return p.id !== id; });
      save(d);
    },

    getBudget: function () { return load().budget; },
    setBudget: function (v) { var d = load(); d.budget = v; save(d); },
    getThreshold: function () { return load().threshold; },
    setThreshold: function (v) { var d = load(); d.threshold = v; save(d); },

    getUser: function () { return load().user; },
    setUser: function (patch) { var d = load(); d.user = Object.assign(d.user, patch); save(d); },

    /* Aggregations */
    monthPurchases: function (year, month) {
      var pre = year + '-' + pad(month + 1);
      return load().purchases.filter(function (p) { return p.date.indexOf(pre) === 0; });
    },
    totals: function (list) {
      var cups = list.length, spent = 0, byDrink = {}, byCategory = {};
      list.forEach(function (p) {
        spent += p.price;
        byDrink[p.drink] = (byDrink[p.drink] || 0) + 1;
        byCategory[p.category] = (byCategory[p.category] || 0) + 1;
      });
      var fav = '—';
      var max = 0;
      for (var k in byDrink) if (byDrink[k] > max) { max = byDrink[k]; fav = k; }
      return { cups: cups, spent: spent, fav: fav, byDrink: byDrink, byCategory: byCategory };
    },

    setSession: setSession,
    getSession: getSession,
    clearSession: clearSession,
    requireAuth: requireAuth
  };
})();
