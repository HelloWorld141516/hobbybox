// Карточка товара: рендер по slug из адреса страницы (ЧПУ), количество, корзина, «Купить в 1 клик»
(function () {
  "use strict";

  // slug из пути вида /hobbybox/product/<slug>/index.html
  var parts = window.location.pathname.split("/").filter(function (s) { return s && s !== "index.html"; });
  var slug = parts[parts.length - 1];
  var p = window.HB.byId(slug);
  if (!p) { window.location.href = "../../catalog/"; return; }

  HB_PRODUCTS.forEach(function (x) { x.link = "../../product/" + x.slug + "/"; });

  // Событие просмотра карточки (для воронки view_item → add_to_cart → purchase)
  window.hbTrack("view_item", { item_id: p.slug, item_name: p.title, price: p.price, category: p.type });

  // «Хлебные крошки»
  var crumbType = document.getElementById("crumbType");
  crumbType.textContent = p.type;
  crumbType.href = "../../catalog/?cat=" + encodeURIComponent(p.type);
  document.getElementById("crumbTitle").textContent = p.title;

  // Витрина
  var tile = document.getElementById("pTile");
  tile.textContent = p.emoji;
  tile.style.background = p.tileColor;
  document.getElementById("pTitle").textContent = p.title;
  document.getElementById("pPublisher").textContent = "Издательство " + p.publisher;
  document.getElementById("pSku").textContent = p.sku;
  document.getElementById("pRating").textContent = p.rating;
  document.getElementById("pReviews").textContent = p.reviews;
  document.getElementById("pPrice").textContent = window.HB.money(p.price);
  if (p.oldPrice) {
    var oldEl = document.getElementById("pOld");
    oldEl.hidden = false;
    oldEl.textContent = window.HB.money(p.oldPrice);
    var chip = document.getElementById("pDiscount");
    chip.hidden = false;
    chip.textContent = "−" + window.HB.discount(p) + " %";
  }
  var stockEl = document.getElementById("pStock");
  if (p.stock) {
    stockEl.textContent = "✓ В наличии — Санкт-Петербург, Невский пр., 1";
  } else {
    stockEl.textContent = "Под заказ — поступление 5–7 дней";
    stockEl.classList.add("out");
  }

  // Таблица характеристик
  var specs = [
    ["Тип", p.specType],
    ["Число игроков", p.playersLabel],
    ["Возраст", p.age + "+"],
    ["Время партии", p.time],
    ["Комплектация", p.comp],
    ["Язык", p.lang],
    ["Издательство", p.publisher],
    ["Артикул", p.sku]
  ];
  if (p.oldPrice) specs.splice(2, 0, ["Цена со скидкой", window.HB.discount(p) + " % («Хит месяца»)"]);
  document.getElementById("pSpecs").innerHTML = specs.map(function (r) {
    return '<div class="row"><div class="k">' + r[0] + '</div><div class="v">' + r[1] + "</div></div>";
  }).join("");

  // Количество
  var qtyInput = document.getElementById("qty");
  document.getElementById("qtyMinus").addEventListener("click", function () {
    qtyInput.value = Math.max(1, (parseInt(qtyInput.value, 10) || 1) - 1);
  });
  document.getElementById("qtyPlus").addEventListener("click", function () {
    qtyInput.value = (parseInt(qtyInput.value, 10) || 1) + 1;
  });
  qtyInput.addEventListener("change", function () {
    if (!parseInt(qtyInput.value, 10) || parseInt(qtyInput.value, 10) < 1) qtyInput.value = 1;
  });

  // «В корзину» с учётом количества
  document.getElementById("addBtn").addEventListener("click", function () {
    var btn = this;
    window.HB.addToCart(p.slug, parseInt(qtyInput.value, 10) || 1);
    showToast("Товар добавлен в корзину");
    btn.textContent = "✓ В корзине";
    setTimeout(function () { btn.textContent = "В корзину"; }, 1300);
  });

  // Похожие товары: тот же тип, затем остальные
  var related = HB_PRODUCTS.filter(function (x) { return x.slug !== p.slug && x.type === p.type; });
  if (related.length < 4) {
    HB_PRODUCTS.forEach(function (x) {
      if (related.length >= 4) return;
      if (x.slug !== p.slug && related.indexOf(x) === -1) related.push(x);
    });
  }
  document.getElementById("relatedGrid").innerHTML = related.slice(0, 4).map(window.HB.cardHTML).join("");

  // «Купить в 1 клик»
  var modal = document.getElementById("oneClickModal");
  document.getElementById("oneClickBtn").addEventListener("click", function () {
    document.getElementById("oneClickErr").style.display = "none";
    document.getElementById("oneClickPhone").value = "";
    modal.classList.add("open");
  });
  document.getElementById("modalClose").addEventListener("click", function () { modal.classList.remove("open"); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("open"); });
  document.getElementById("oneClickSubmit").addEventListener("click", function () {
    var phone = document.getElementById("oneClickPhone").value.trim();
    if (!phone) { document.getElementById("oneClickErr").style.display = "block"; return; }
    modal.classList.remove("open");
    showToast("Заявка принята! Позвоним по номеру " + phone);
    window.hbTrack("one_click_request", { item_id: p.slug, quantity: parseInt(qtyInput.value, 10) || 1 });
  });

  function showToast(msg) {
    var t = document.getElementById("toast") || document.body;
    var el = document.createElement("div");
    el.className = "toast show";
    el.textContent = msg;
    document.body.appendChild(el);
    setTimeout(function () { el.classList.remove("show"); setTimeout(function () { el.remove(); }, 300); }, 2400);
  }
})();
