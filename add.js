/* add.js — drink picker, preview card, form submit */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('add');
  lucide.createIcons();

  var MENU = Store.MENU;
 var FALLBACK_IMAGE = 'IMS566/ZUS%20IMAGE/images%20(2).jpg';
  var selected = MENU[0];

  function imagePath(drink) {
    return drink && drink.image ? drink.image : FALLBACK_IMAGE;
  }

  function servingLabel() {
    if (sizeSel && sizeSel.value) return sizeSel.value;
    if (Array.isArray(selected.temperature) && selected.temperature.length) return selected.temperature[0];
    return 'Regular';
  }

  /* Build menu cards */
  var grid = document.getElementById('menu-grid');
  grid.innerHTML = MENU.map(function (m, i) {
    return '<button type="button" class="drink-card' + (i === 0 ? ' selected' : '') + '" data-i="' + i + '">' +
      '<img src="' + imagePath(m) + '" alt="' + m.name + '" onerror="this.onerror=null;this.src=\'' + FALLBACK_IMAGE + '\';" />' +
      '<div class="dc-body"><div class="dc-name">' + m.name + '</div><div class="dc-price">' + Store.money(m.price) + '</div></div>' +
      '</button>';
  }).join('');

  /* Build drink select */
  var drinkSel = document.getElementById('f-drink');
  drinkSel.innerHTML = MENU.map(function (m) { return '<option value="' + m.name + '">' + m.name + ' — ' + Store.money(m.price) + '</option>'; }).join('');

  var sizeSel = document.getElementById('f-size');
  var catInput = document.getElementById('f-category');
  var priceInput = document.getElementById('f-price');
  var dateInput = document.getElementById('f-date');
  var flavourGroup = document.getElementById('flavour-group');
  var flavourOptions = document.getElementById('flavour-options');
  var beansGroup = document.getElementById('beans-group');
  var beansOptions = document.getElementById('beans-options');
  var selectedFlavour = '';
  var selectedBeans = '';
  dateInput.value = new Date().toISOString().slice(0, 10);
  dateInput.max = dateInput.value;

  function updatePreview() {
    var previewImage = document.getElementById('pv-img');
    previewImage.onerror = function () {
      previewImage.onerror = null;
      previewImage.src = FALLBACK_IMAGE;
    };
    previewImage.src = imagePath(selected);
    previewImage.alt = selected.name + ' preview';
    document.getElementById('pv-name').textContent = selected.name;
    document.getElementById('pv-price').textContent = Store.money(parseFloat(priceInput.value) || selected.price);
    document.getElementById('pv-meta').textContent = catInput.value + ' · ' + servingLabel() + ' · auto-calculated price';
  }

  function renderPills(group, host, options, activeValue, onSelect) {
    if (!Array.isArray(options) || !options.length) {
      group.style.display = 'none';
      host.innerHTML = '';
      return;
    }

    group.style.display = '';
    host.innerHTML = '';
    host.style.display = 'flex';
    host.style.flexWrap = 'wrap';
    host.style.gap = '8px';

    options.forEach(function (option) {
      var button = document.createElement('button');
      var active = option === activeValue;
      button.type = 'button';
      button.textContent = option;
      button.setAttribute('aria-pressed', String(active));
      button.style.border = active ? '1.5px solid #D4A373' : '1.5px solid #E6E4DC';
      button.style.background = active ? '#F6EADB' : '#FFFFFF';
      button.style.color = '#1A2B49';
      button.style.borderRadius = '999px';
      button.style.padding = '8px 14px';
      button.style.font = '600 13px Plus Jakarta Sans, Segoe UI, sans-serif';
      button.style.cursor = 'pointer';
      button.style.transition = 'all .2s ease';
      button.addEventListener('click', function () {
        onSelect(option);
      });
      host.appendChild(button);
    });
  }

  function setFlavour(value) {
    selectedFlavour = value;
    renderPills(flavourGroup, flavourOptions, selected.flavours, selectedFlavour, setFlavour);
  }

  function setBeans(value) {
    selectedBeans = value;
    renderPills(beansGroup, beansOptions, selected.beans, selectedBeans, setBeans);
  }

  function syncCustomizationOptions() {
    if (Array.isArray(selected.flavours) && selected.flavours.length) {
      selectedFlavour = selected.flavours[0];
      renderPills(flavourGroup, flavourOptions, selected.flavours, selectedFlavour, setFlavour);
    } else {
      selectedFlavour = '';
      renderPills(flavourGroup, flavourOptions, null, '', setFlavour);
    }

    if (Array.isArray(selected.beans) && selected.beans.length) {
      selectedBeans = selected.beans[0];
      renderPills(beansGroup, beansOptions, selected.beans, selectedBeans, setBeans);
    } else {
      selectedBeans = '';
      renderPills(beansGroup, beansOptions, null, '', setBeans);
    }
  }

  function syncSizeOptions() {
    if (!sizeSel) return;
    var current = sizeSel.value;
    var options = Array.isArray(selected.sizes) && selected.sizes.length
      ? selected.sizes
      : Array.isArray(selected.temperature) && selected.temperature.length
        ? selected.temperature
        : ['Regular'];
    sizeSel.innerHTML = options.map(function (option) {
      return '<option' + (option === current ? ' selected' : '') + '>' + option + '</option>';
    }).join('');
  }

  function pick(menuIndex) {
    selected = MENU[menuIndex];
    drinkSel.value = selected.name;
    catInput.value = selected.category;
    priceInput.value = selected.price.toFixed(2);
    syncSizeOptions();
    syncCustomizationOptions();
    updatePreview();
    grid.querySelectorAll('.drink-card').forEach(function (c) {
      c.classList.toggle('selected', Number(c.dataset.i) === menuIndex);
    });
  }

  grid.addEventListener('click', function (e) {
    var card = e.target.closest('.drink-card');
    if (card) pick(Number(card.dataset.i));
  });

  drinkSel.addEventListener('change', function () {
    var idx = MENU.findIndex(function (m) { return m.name === drinkSel.value; });
    if (idx >= 0) pick(idx);
  });
  priceInput.addEventListener('input', updatePreview);
  if (sizeSel) sizeSel.addEventListener('change', updatePreview);
  catInput.value = selected.category;
  priceInput.value = selected.price.toFixed(2);
  syncSizeOptions();
  syncCustomizationOptions();
  updatePreview();

  /* Submit */
  document.getElementById('purchase-form').addEventListener('submit', function (e) {
    e.preventDefault();
    var price = parseFloat(priceInput.value);
    if (!drinkSel.value) { App.toast('Please choose a drink.', 'error'); return; }
    if (isNaN(price) || price < 0) { App.toast('Please enter a valid price.', 'error'); return; }
    if (!dateInput.value) { App.toast('Please choose a date.', 'error'); return; }

    var purchase = {
      drink: drinkSel.value,
      category: catInput.value || 'Coffee',
      size: sizeSel ? sizeSel.value : 'Regular',
      temperature: Array.isArray(selected.temperature) ? selected.temperature[0] : '',
      price: price,
      date: dateInput.value,
      notes: document.getElementById('f-notes').value.trim()
    };
    if (selectedFlavour && selectedFlavour !== 'None') purchase.flavour = selectedFlavour;
    if (selectedBeans) purchase.beans = selectedBeans;
    Store.addPurchase(purchase);

    var t = Store.totals(Store.monthPurchases(new Date().getFullYear(), new Date().getMonth()));
    if (t.spent > Store.getBudget()) {
      App.toast('Budget exceeded — ' + Store.money(t.spent - Store.getBudget()) + ' over your limit!', 'error');
    } else if (t.spent >= Store.getBudget() * (Store.getThreshold() / 100)) {
      App.toast('You are past ' + Store.getThreshold() + '% of your budget.', 'warn');
    } else {
      App.toast(drinkSel.value + ' logged. Enjoy!');
    }
    setTimeout(function () { window.location.href = 'history.html'; }, 1100);
  });

  lucide.createIcons();
})();
