// Страница каталога: фильтры по цене, типу, числу игроков, возрасту и наличию + сортировка
(function () {
  "use strict";

  HB_PRODUCTS.forEach(function (p) { p.link = "../product/" + p.slug + "/"; });

  var params = new URLSearchParams(window.location.search);
  var q = (params.get("q") || "").trim().toLowerCase();
  var cat = params.get("cat") || "";

  var state = {
    priceMin: null,
    priceMax: null,
    types: new Set(),
    players: new Set(),   // "2", "3-5", "6+"
    ages: new Set(),
    stockOnly: false,
    sort: "popular"
  };

  var grid = document.getElementById("grid");
  var emptyBox = document.getElementById("emptyBox");
  var foundLine = document.getElementById("foundLine");
  var sortSelect = document.getElementById("sort");

  // --- чекбоксы типов со счётчиками ---
  var typeGroup = document.getElementById("typeGroup");
  HB_TYPES.forEach(function (t) {
    var n = HB_PRODUCTS.filter(function (p) { return p.type === t; }).length;
    var label = document.createElement("label");
    label.className = "fcheck";
    label.innerHTML = '<input type="checkbox" data-type="' + t + '"> ' + t +
      ' <span class="cnt">(' + n + ")</span>";
    typeGroup.appendChild(label);
  });

  // --- начальное состояние из URL ---
  if (params.get("stock") === "1") { state.stockOnly = true; document.getElementById("inStockOnly").checked = true; }
  if (cat && HB_TYPES.indexOf(cat) !== -1) state.types.add(cat);

  var ages = params.get("age");
  if (ages) ages.split(",").forEach(function (a) {
    var box = document.querySelector('[data-age="' + a + '"]');
    if (box) { box.checked = true; state.ages.add(parseInt(a, 10)); }
  });

  var minP = parseInt(params.get("minprice"), 10);
  var maxP = parseInt(params.get("maxprice"), 10);
  if (!isNaN(minP)) { state.priceMin = minP; document.getElementById("priceMin").value = minP; }
  if (!isNaN(maxP)) { state.priceMax = maxP; document.getElementById("priceMax").value = maxP; }

  // --- заголовки, «хлебные крошки», подсветка меню ---
  var pageTitle = document.getElementById("pageTitle");
  var crumbCat = document.getElementById("crumbCat");
  if (cat && HB_TYPES.indexOf(cat) !== -1) {
    pageTitle.textContent = cat;
    crumbCat.textContent = cat;
    document.title = cat + " — купить в СПб | Каталог «ХоббиБокс»";
  }
  if (q) {
    pageTitle.textContent = 'Поиск: «' + q + "»";
    crumbCat.textContent = "Поиск";
  }

  // --- фильтрация ---
  function playersMatch(p, key) {
    var a = p.players[0], b = p.players[1];
    if (key === "2") return a <= 2 && b >= 2;
    if (key === "3-5") return a <= 5 && b >= 3;
    if (key === "6+") return b >= 6;
    return true;
  }

  function ageMatch(p, age) { return p.age <= age; }

  function popularity(p) {
    var score = p.reviews;
    if (p.hit) score += 1000;
    if (p.isNew) score += 300;
    return score;
  }

  function currentList() {
    var list = HB_PRODUCTS.filter(function (p) {
      if (state.priceMin !== null && p.price < state.priceMin) return false;
      if (state.priceMax !== null && p.price > state.priceMax) return false;
      if (state.types.size && !state.types.has(p.type)) return false;
      if (state.players.size) {
        var ok = false;
        state.players.forEach(function (key) { if (playersMatch(p, key)) ok = true; });
        if (!ok) return false;
      }
      if (state.ages.size) {
        var ageOk = false;
        state.ages.forEach(function (a) { if (ageMatch(p, a)) ageOk = true; });
        if (!ageOk) return false;
      }
      if (state.stockOnly && !p.stock) return false;
      if (q && (p.title + " " + p.specType + " " + p.publisher).toLowerCase().indexOf(q) === -1) return false;
      return true;
    });

    if (state.sort === "priceAsc") list.sort(function (a, b) { return a.price - b.price; });
    else if (state.sort === "priceDesc") list.sort(function (a, b) { return b.price - a.price; });
    else if (state.sort === "rating") list.sort(function (a, b) { return parseFloat(b.rating.replace(",", ".")) - parseFloat(a.rating.replace(",", ".")); });
    else if (state.sort === "name") list.sort(function (a, b) { return a.title.localeCompare(b.title, "ru"); });
    else list.sort(function (a, b) { return popularity(b) - popularity(a); });

    return list;
  }

  function render() {
    var list = currentList();
    grid.innerHTML = list.map(window.HB.cardHTML).join("");
    emptyBox.hidden = list.length > 0;
    var parts = [];
    parts.push("Найдено товаров: " + list.length);
    if (q) parts.push('по запросу «' + q + "»");
    if (cat && HB_TYPES.indexOf(cat) !== -1) parts.push("в категории «" + cat + "»");
    foundLine.textContent = parts.join(" ");
    window.hbTrack("view_item_list", { item_count: list.length, category: cat || "все", query: q || null });
  }

  // --- обработчики фильтров ---
  document.getElementById("filters").addEventListener("change", function (e) {
    var t = e.target;
    if (t.name === "priceMin" || t.id === "priceMin") { var v = parseInt(t.value, 10); state.priceMin = isNaN(v) ? null : v; }
    else if (t.id === "priceMax") { var v2 = parseInt(t.value, 10); state.priceMax = isNaN(v2) ? null : v2; }
    else if (t.dataset.type) {
      if (t.checked) state.types.add(t.dataset.type); else state.types.delete(t.dataset.type);
    } else if (t.dataset.players) {
      if (t.checked) state.players.add(t.dataset.players); else state.players.delete(t.dataset.players);
    } else if (t.dataset.age) {
      if (t.checked) state.ages.add(parseInt(t.dataset.age, 10)); else state.ages.delete(parseInt(t.dataset.age, 10));
    } else if (t.id === "inStockOnly") {
      state.stockOnly = t.checked;
    }
    render();
  });

  sortSelect.addEventListener("change", function () {
    state.sort = sortSelect.value;
    render();
  });

  function resetAll() {
    state.priceMin = null; state.priceMax = null;
    state.types.clear(); state.players.clear(); state.ages.clear();
    state.stockOnly = false; state.sort = "popular";
    sortSelect.value = "popular";
    document.getElementById("priceMin").value = "";
    document.getElementById("priceMax").value = "";
    document.getElementById("inStockOnly").checked = false;
    document.querySelectorAll("#filters input[type=checkbox]").forEach(function (c) { c.checked = false; });
    if (window.history && window.history.replaceState) {
      window.history.replaceState({}, "", window.location.pathname);
    }
    render();
  }

  document.getElementById("resetFilters").addEventListener("click", resetAll);
  document.getElementById("emptyReset").addEventListener("click", resetAll);

  render();
})();
