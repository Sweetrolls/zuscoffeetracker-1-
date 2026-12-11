/* add.js — drink picker, purchase form and Add New Drink modal */
(function () {
  if (!Store.requireAuth()) return;
  App.initShell('add');
  if (window.lucide) lucide.createIcons();

  var SVG_CUP_FALLBACK = 'data:image/svg+xml;utf8,' + encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="200" height="200" viewBox="0 0 200 200"><rect width="200" height="200" rx="28" fill="#F6EADB"/><path d="M64 62h72l-8 84a12 12 0 0 1-12 11H84a12 12 0 0 1-12-11L64 62z" fill="#1A2B49"/><rect x="58" y="50" width="84" height="14" rx="7" fill="#D4A373"/><circle cx="100" cy="105" r="16" fill="#D4A373"/></svg>'
  );
  var FALLBACK_IMAGE = 'IMS566/ZUS%20IMAGE/images_(2).jpg';
  var CUSTOM_DRINKS_KEY = 'zus_custom_drinks_v1';
  var selected = null;
  var selectedTemp = '';
  var selectedFlavour = '';
  var selectedBeans = '';

  var grid = document.getElementById('menu-grid');
  var drinkSel = document.getElementById('f-drink');
  var sizeSel = document.getElementById('f-size');
  var catInput = document.getElementById('f-category');
  var priceInput = document.getElementById('f-price');
  var dateInput = document.getElementById('f-date');
  var tempGroup = document.getElementById('temp-group');
  var tempOptions = document.getElementById('temp-options');
  var flavourGroup = document.getElementById('flavour-group');
  var flavourOptions = document.getElementById('flavour-options');
  var beansGroup = document.getElementById('beans-group');
  var beansOptions = document.getElementById('beans-options');

  Store.load();
  dateInput.value = new Date().toISOString().slice(0, 10);
  dateInput.max = dateInput.value;

  function escapeHtml(value) {
    return String(value == null ? '' : value).replace(/[&<>'"]/g, function (char) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', "'": '&#39;', '"': '&quot;' }[char];
    });
  }

  function imagePath(drink) { return drink && drink.image ? drink.image : FALLBACK_IMAGE; }

  function applySafeImg(imgEl, src) {
    imgEl.onerror = function () {
      imgEl.onerror = null;
      if (String(imgEl.src).indexOf('images_(2).jpg') !== -1) imgEl.src = SVG_CUP_FALLBACK;
      else applySafeImg(imgEl, FALLBACK_IMAGE);
    };
    imgEl.src = src || FALLBACK_IMAGE;
  }

  function servingLabel() {
    if (selectedTemp) return selectedTemp;
    if (sizeSel && sizeSel.value) return sizeSel.value;
    if (selected && Array.isArray(selected.temperature) && selected.temperature.length) return selected.temperature[0];
    return 'Regular';
  }

  function loadCustomDrinks() {
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(CUSTOM_DRINKS_KEY) || '[]'); } catch (e) { saved = []; }
    if (!Array.isArray(saved)) return;
    saved.forEach(function (drink) {
      if (drink && drink.name && !Store.MENU.some(function (item) { return item.name.toLowerCase() === drink.name.toLowerCase(); })) Store.MENU.push(drink);
    });
  }

  function renderMenu() {
    if (!selected && Store.MENU.length) selected = Store.MENU[0];
    grid.innerHTML = Store.MENU.map(function (item, index) {
      return '<button type="button" class="drink-card' + (selected && item.name === selected.name ? ' selected' : '') + '" data-i="' + index + '">' +
        '<img src="' + escapeHtml(imagePath(item)) + '" alt="' + escapeHtml(item.name) + '" />' +
        '<div class="dc-body"><div class="dc-name">' + escapeHtml(item.name) + '</div><div class="dc-price">' + Store.money(item.price) + '</div></div></button>';
    }).join('');
    grid.querySelectorAll('img').forEach(function (img) { applySafeImg(img, img.getAttribute('src')); });
    var previous = drinkSel.value;
    drinkSel.innerHTML = Store.MENU.map(function (item) {
      return '<option value="' + escapeHtml(item.name) + '">' + escapeHtml(item.name) + ' — ' + Store.money(item.price) + '</option>';
    }).join('');
    if (previous && Store.MENU.some(function (item) { return item.name === previous; })) drinkSel.value = previous;
    else if (selected) drinkSel.value = selected.name;
  }

  function updateOrderPreview() {
    if (!selected) return;
    var previewImage = document.getElementById('pv-img');
    applySafeImg(previewImage, imagePath(selected));
    previewImage.alt = selected.name + ' preview';
    var badge = document.getElementById('pv-badge');
    if (badge) badge.innerHTML = '<i data-lucide="tag"></i>' + escapeHtml(catInput.value || selected.category);
    document.getElementById('pv-name').textContent = selected.name;
    document.getElementById('pv-price').textContent = Store.money(parseFloat(priceInput.value) || selected.price);
    document.getElementById('pv-meta').textContent = (catInput.value || selected.category) + ' · ' + servingLabel() + ' · auto-calculated price';
    if (window.lucide) lucide.createIcons();
  }

  function renderPills(group, host, options, activeValue, onSelect) {
    if (!group || !host) return;
    if (!Array.isArray(options) || !options.length) { group.style.display = 'none'; host.innerHTML = ''; return; }
    group.style.display = 'block'; host.innerHTML = ''; host.style.display = 'flex'; host.style.flexWrap = 'wrap'; host.style.gap = '8px';
    options.forEach(function (option) {
      var button = document.createElement('button');
      var active = option === activeValue;
      button.type = 'button'; button.textContent = option; button.setAttribute('aria-pressed', String(active));
      button.style.border = active ? '1.5px solid #D4A373' : '1.5px solid #E6E4DC';
      button.style.background = active ? '#F6EADB' : '#FFFFFF'; button.style.color = '#1A2B49';
      button.style.borderRadius = '999px'; button.style.padding = '8px 14px';
      button.style.font = '600 13px Plus Jakarta Sans, Segoe UI, sans-serif'; button.style.cursor = 'pointer';
      button.addEventListener('click', function () { onSelect(option); });
      host.appendChild(button);
    });
  }

  function setTemp(value) { selectedTemp = value; renderPills(tempGroup, tempOptions, selected && selected.temperature, selectedTemp, setTemp); updateOrderPreview(); }
  function setFlavour(value) { selectedFlavour = value; renderPills(flavourGroup, flavourOptions, selected && selected.flavours, selectedFlavour, setFlavour); }
  function setBeans(value) { selectedBeans = value; renderPills(beansGroup, beansOptions, selected && selected.beans, selectedBeans, setBeans); }

  function syncCustomizationOptions() {
    selectedTemp = Array.isArray(selected.temperature) && selected.temperature.length ? selected.temperature[0] : '';
    renderPills(tempGroup, tempOptions, selected.temperature, selectedTemp, setTemp);
    selectedFlavour = Array.isArray(selected.flavours) && selected.flavours.length ? selected.flavours[0] : '';
    renderPills(flavourGroup, flavourOptions, selected.flavours, selectedFlavour, setFlavour);
    selectedBeans = Array.isArray(selected.beans) && selected.beans.length ? selected.beans[0] : '';
    renderPills(beansGroup, beansOptions, selected.beans, selectedBeans, setBeans);
  }

  function pick(menuIndex) {
    if (!Store.MENU[menuIndex]) return;
    selected = Store.MENU[menuIndex];
    drinkSel.value = selected.name;
    catInput.value = selected.category || 'Coffee';
    priceInput.value = Number(selected.price).toFixed(2);
    syncCustomizationOptions(); updateOrderPreview();
    grid.querySelectorAll('.drink-card').forEach(function (card) { card.classList.toggle('selected', Number(card.dataset.i) === menuIndex); });
  }

  loadCustomDrinks();
  renderMenu();
  if (Store.MENU.length) pick(0);
  grid.addEventListener('click', function (event) { var card = event.target.closest('.drink-card'); if (card) pick(Number(card.dataset.i)); });
  drinkSel.addEventListener('change', function () { var index = Store.MENU.findIndex(function (item) { return item.name === drinkSel.value; }); if (index >= 0) pick(index); });
  priceInput.addEventListener('input', updateOrderPreview);

  var purchaseForm = document.getElementById('purchase-form');
  purchaseForm.addEventListener('reset', function () { setTimeout(function () { dateInput.value = new Date().toISOString().slice(0, 10); if (Store.MENU.length) pick(0); }, 0); });
  purchaseForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var price = parseFloat(priceInput.value);
    if (!drinkSel.value) { App.toast('Please choose a drink.', 'error'); return; }
    if (isNaN(price) || price < 0) { App.toast('Please enter a valid price.', 'error'); return; }
    if (!dateInput.value) { App.toast('Please choose a date.', 'error'); return; }
    var purchase = {
      drink: drinkSel.value, category: catInput.value || 'Coffee', size: servingLabel(),
      temperature: selectedTemp || '', price: price, date: dateInput.value,
      notes: document.getElementById('f-notes').value.trim()
    };
    if (selectedFlavour && selectedFlavour !== 'None') purchase.flavour = selectedFlavour;
    if (selectedBeans) purchase.beans = selectedBeans;
    Store.addPurchase(purchase);
    var totals = Store.totals(Store.monthPurchases(new Date().getFullYear(), new Date().getMonth()));
    if (totals.spent > Store.getBudget()) App.toast('Budget exceeded — ' + Store.money(totals.spent - Store.getBudget()) + ' over your limit!', 'error');
    else if (totals.spent >= Store.getBudget() * (Store.getThreshold() / 100)) App.toast('You are past ' + Store.getThreshold() + '% of your budget.', 'warn');
    else App.toast(drinkSel.value + ' logged. Enjoy!');
    setTimeout(function () { window.location.href = 'history.html'; }, 1000);
  });

  var modalBackdrop = document.getElementById('drink-modal-backdrop');
  var openModalBtn = document.getElementById('open-add-drink');
  var cancelModalBtn = document.getElementById('drink-cancel');
  var clearImageBtn = document.getElementById('nd-clear-image');
  var drinkForm = document.getElementById('drink-form');
  var categorySel = document.getElementById('nd-category');
  var newCategoryInput = document.getElementById('nd-new-category');
  var nameInput = document.getElementById('nd-name');
  var newPriceInput = document.getElementById('nd-price');
  var uploadInput = document.getElementById('nd-upload');
  var modalPreviewImg = document.getElementById('nd-preview');
  var modalPreviewLabel = document.getElementById('nd-preview-label');
  var thumbGrid = document.getElementById('nd-thumb-grid');
  var chosenImage = '';

  var GALLERY_IMAGES = [
    'IMS566/ZUS%20IMAGE/spanish_latte.png', 'IMS566/ZUS%20IMAGE/CEO.png', 'IMS566/ZUS%20IMAGE/buttercreme.png',
    'IMS566/ZUS%20IMAGE/Americano.png', 'IMS566/ZUS%20IMAGE/cappuccino.png', 'IMS566/ZUS%20IMAGE/iced_latte.png',
    'IMS566/ZUS%20IMAGE/caramel_macchiato.png', 'IMS566/ZUS%20IMAGE/Iced_Matcha_Latte.png',
    'IMS566/ZUS%20IMAGE/Matcha_Strawberry_Latte.png', 'IMS566/ZUS%20IMAGE/Not_Pistachio_Latte.png',
    'IMS566/ZUS%20IMAGE/australian_chocolate.png', 'IMS566/ZUS%20IMAGE/double_choc_frappe.png',
    'IMS566/ZUS%20IMAGE/salted_caramel_frappe.png', 'IMS566/ZUS%20IMAGE/Spanish-Latte-Frappe.png',
    'IMS566/ZUS%20IMAGE/iced_cafe-mocha.png', 'IMS566/ZUS%20IMAGE/french_vanilla_latte.png',
    'IMS566/ZUS%20IMAGE/salted_caramel_latte.png', 'IMS566/ZUS%20IMAGE/Butterbae-1.png',
    'IMS566/ZUS%20IMAGE/iced-ZUS-Gula-Melaka-top.png'
  ];

  function renderCategoryOptions() {
    var categories = [];
    Store.MENU.forEach(function (item) { if (item.category && categories.indexOf(item.category) < 0) categories.push(item.category); });
    categorySel.innerHTML = categories.map(function (category) { return '<option value="' + escapeHtml(category) + '">' + escapeHtml(category) + '</option>'; }).join('');
  }

  function renderThumbs() {
    thumbGrid.innerHTML = GALLERY_IMAGES.map(function (src) {
      return '<button type="button" class="nd-thumb' + (chosenImage === src ? ' selected' : '') + '" data-src="' + src + '"><img src="' + src + '" alt="Menu image option" /></button>';
    }).join('');
    thumbGrid.querySelectorAll('img').forEach(function (img) { applySafeImg(img, img.getAttribute('src')); });
  }

  function updateModalImagePreview() {
    if (chosenImage) { applySafeImg(modalPreviewImg, chosenImage); modalPreviewLabel.textContent = 'Image selected'; }
    else { applySafeImg(modalPreviewImg, FALLBACK_IMAGE); modalPreviewLabel.textContent = 'No image selected'; }
  }

  function openModal() {
    renderCategoryOptions(); renderThumbs();
    nameInput.value = ''; newCategoryInput.value = ''; newPriceInput.value = ''; uploadInput.value = ''; chosenImage = '';
    document.querySelectorAll('.img-tab').forEach(function (tab) { tab.classList.toggle('active', tab.dataset.src === 'gallery'); });
    document.getElementById('img-panel-gallery').style.display = 'block';
    document.getElementById('img-panel-upload').style.display = 'none';
    document.querySelectorAll('input[name="nd-temp"]').forEach(function (checkbox) { checkbox.checked = true; });
    updateModalImagePreview(); modalBackdrop.style.display = 'grid'; nameInput.focus();
    if (window.lucide) lucide.createIcons();
  }

  function closeModal() { modalBackdrop.style.display = 'none'; }
  openModalBtn.addEventListener('click', openModal);
  cancelModalBtn.addEventListener('click', closeModal);
  modalBackdrop.addEventListener('click', function (event) { if (event.target === modalBackdrop) closeModal(); });
  document.addEventListener('keydown', function (event) { if (event.key === 'Escape' && modalBackdrop.style.display === 'grid') closeModal(); });

  document.querySelectorAll('.img-tab').forEach(function (tab) {
    tab.addEventListener('click', function () {
      document.querySelectorAll('.img-tab').forEach(function (item) { item.classList.toggle('active', item === tab); });
      var gallery = tab.dataset.src === 'gallery';
      document.getElementById('img-panel-gallery').style.display = gallery ? 'block' : 'none';
      document.getElementById('img-panel-upload').style.display = gallery ? 'none' : 'block';
      if (window.lucide) lucide.createIcons();
    });
  });

  clearImageBtn.addEventListener('click', function () { chosenImage = ''; uploadInput.value = ''; updateModalImagePreview(); renderThumbs(); });
  thumbGrid.addEventListener('click', function (event) {
    var thumb = event.target.closest('.nd-thumb');
    if (!thumb) return;
    chosenImage = thumb.dataset.src; uploadInput.value = ''; updateModalImagePreview(); renderThumbs();
  });

  function compressImageFile(file, callback) {
    var reader = new FileReader();
    reader.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maxSide = 480, width = img.width, height = img.height;
        if (width > maxSide || height > maxSide) {
          if (width > height) { height = Math.round(height * maxSide / width); width = maxSide; }
          else { width = Math.round(width * maxSide / height); height = maxSide; }
        }
        var canvas = document.createElement('canvas'); canvas.width = width; canvas.height = height;
        canvas.getContext('2d').drawImage(img, 0, 0, width, height);
        callback(null, canvas.toDataURL('image/jpeg', 0.82));
      };
      img.onerror = function () { callback(new Error('Could not decode image.')); };
      img.src = String(reader.result);
    };
    reader.onerror = function () { callback(new Error('Could not read file.')); };
    reader.readAsDataURL(file);
  }

  uploadInput.addEventListener('change', function () {
    var file = uploadInput.files && uploadInput.files[0];
    if (!file) return;
    compressImageFile(file, function (error, dataUrl) {
      if (error) { App.toast('Could not read that image — please try another file.', 'error'); uploadInput.value = ''; return; }
      chosenImage = dataUrl; updateModalImagePreview(); renderThumbs();
    });
  });

  drinkForm.addEventListener('submit', function (event) {
    event.preventDefault();
    var name = nameInput.value.trim();
    var price = parseFloat(newPriceInput.value);
    var customCategory = newCategoryInput.value.trim();
    if (!name) { App.toast('Please give the drink a name.', 'error'); nameInput.focus(); return; }
    if (Store.MENU.some(function (item) { return item.name.toLowerCase() === name.toLowerCase(); })) { App.toast('That drink is already on the menu.', 'error'); nameInput.focus(); return; }
    if (isNaN(price) || price < 0) { App.toast('Please enter a valid price.', 'error'); newPriceInput.focus(); return; }
    var temperatures = Array.from(document.querySelectorAll('input[name="nd-temp"]:checked')).map(function (checkbox) { return checkbox.value; });
    var drink = { name: name, category: customCategory || categorySel.value || 'Signature', price: price, image: chosenImage || FALLBACK_IMAGE };
    if (temperatures.length) drink.temperature = temperatures;
    var saved = [];
    try { saved = JSON.parse(localStorage.getItem(CUSTOM_DRINKS_KEY) || '[]'); } catch (error) { saved = []; }
    if (!Array.isArray(saved)) saved = [];
    saved.push(drink);
    try {
      localStorage.setItem(CUSTOM_DRINKS_KEY, JSON.stringify(saved));
      Store.MENU.push(drink);
    } catch (error) { App.toast('Could not save this drink. Browser storage may be full.', 'error'); return; }
    closeModal(); renderMenu(); pick(Store.MENU.length - 1);
    App.toast(name + ' added to the menu and selected!');
  });
})();
