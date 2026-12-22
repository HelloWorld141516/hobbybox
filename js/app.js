// Общая логика «ХоббиБокса»: корзина, поиск, аналитические события (учебный контур из раздела 3.2.1)
(function () {
  "use strict";

  // Аналитический контур: события view_item / add_to_cart / purchase
  window.dataLayer = window.dataLayer || [];
  window.hbTrack = function (event, payload) {
    window.dataLayer.push(Object.assign({ event: event }, payload));
    if (window.console) console.log("[аналитика]", event, payload || {});
  };

  // ---- Корзина в localStorage ----
  var CART_KEY = "hb_cart_v1";

  window.HB = {
    products: HB_PRODUCTS,

    getCart: function () {
      try {
        var raw = JSON.parse(localStorage.getItem(CART_KEY) || "{}");
        var clean = {};
        Object.keys(raw).forEach(function (id) {
          var qty = parseInt(raw[id], 10);
          if (qty > 0 && HB.byId(id)) clean[id] = qty;
        });
        return clean;
      } catch (e) { return {}; }
    },

    setCart: function (cart) {
      localStorage.setItem(CART_KEY, JSON.stringify(cart));
      updateCartBadge();
    },

    addToCart: function (id, qty) {
      qty = qty || 1;
      var cart = HB.getCart();
      cart[id] = (cart[id] || 0) + qty;
      HB.setCart(cart);
      var p = HB.byId(id);
      window.hbTrack("add_to_cart", { item_id: id, item_name: p.title, quantity: qty, value: p.price * qty });
    },

    setQty: function (id, qty) {
      var cart = HB.getCart();
      if (qty > 0) cart[id] = qty; else delete cart[id];
      HB.setCart(cart);
    },

    clearCart: function () {
      localStorage.removeItem(CART_KEY);
      updateCartBadge();
    },

    byId: function (id) {
      for (var i = 0; i < HB_PRODUCTS.length; i++) {
        if (HB_PRODUCTS[i].slug === id) return HB_PRODUCTS[i];
      }
      return null;
    },

    money: function (n) {
      return new Intl.NumberFormat("ru-RU").format(n) + " ₽";
    },

    discount: function (p) {
      if (!p.oldPrice) return 0;
      return Math.round((1 - p.price / p.oldPrice) * 100);
    },

    cartCount: function () {
      var cart = HB.getCart(), n = 0;
      Object.keys(cart).forEach(function (id) { n += cart[id]; });
      return n;
    },

    cartSum: function () {
      var cart = HB.getCart(), s = 0;
      Object.keys(cart).forEach(function (id) { s += HB.byId(id).price * cart[id]; });
      return s;
    },

    cardHTML: function (p) {
      var old = p.oldPrice ? ' <span class="old">' + HB.money(p.oldPrice) + "</span>" : "";
      return '<article class="card">' +
        '<div class="tile" style="background:' + p.tileColor + '">' + p.emoji + "</div>" +
        '<h3 class="name"><a href="' + p.link + '">' + p.title + "</a></h3>" +
        '<div class="meta">' + p.specType + " · " + p.playersLabel + " игроков · " + p.age + "+</div>" +
        '<div class="price-row"><span class="price">' + HB.money(p.price) + "</span>" + old + "</div>" +
        (p.stock
          ? '<button class="btn btn-orange" data-add="' + p.slug + '">В корзину</button>'
          : '<button class="btn btn-ghost" disabled>Нет в наличии</button>') +
        "</article>";
    }
  };

  // ---- Поиск ----
  document.addEventListener("submit", function (e) {
    var form = e.target;
    if (form.classList && form.classList.contains("search")) {
      e.preventDefault();
      var q = (form.querySelector("input") || {}).value || "";
      window.location.href = form.getAttribute("data-base") + "catalog/?q=" + encodeURIComponent(q.trim());
    }
  });

  // ---- Делегированное добавление в корзину ----
  document.addEventListener("click", function (e) {
    var btn = e.target.closest ? e.target.closest("[data-add]") : null;
    if (!btn) return;
    var id = btn.getAttribute("data-add");
    var qtyInput = document.getElementById("qty");
    var qty = qtyInput ? parseInt(qtyInput.value, 10) || 1 : 1;
    window.HB.addToCart(id, qty);
    showToast("Товар добавлен в корзину");
    btn.textContent = "✓ В корзине";
    setTimeout(function () { btn.textContent = "В корзину"; }, 1300);
    updateCartBadge();
  });

  // ---- Бейдж корзины ----
  function updateCartBadge() {
    var el = document.getElementById("cartCount");
    if (!el) return;
    var n = window.HB.cartCount();
    el.textContent = n;
    el.classList.toggle("empty", !n);
  }

  // ---- Тост ----
  var toastTimer = null;
  function showToast(msg) {
    var t = document.getElementById("toast");
    if (!t) {
      t = document.createElement("div");
      t.id = "toast";
      t.className = "toast";
      document.body.appendChild(t);
    }
    t.textContent = msg;
    t.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(function () { t.classList.remove("show"); }, 2200);
  }

  // ---- Мобильное меню (burger) ----
  document.addEventListener("click", function (e) {
    if (e.target.id === "burger") {
      document.getElementById("nav").classList.toggle("open");
    }
  });

  // ---- Enter в поиске (на случай блокировки нативной отправки формы) ----
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Enter" || !e.target) return;
    var form = e.target.closest ? e.target.closest("form.search") : null;
    if (!form) return;
    e.preventDefault();
    if (form.requestSubmit) form.requestSubmit(); else form.submit();
  });

  // ---- «Войти» (учебный прототип) ----
  document.addEventListener("click", function (e) {
    if (e.target.id === "loginLink") {
      e.preventDefault();
      var t = document.createElement("div");
      t.className = "toast show";
      t.textContent = "Учебный прототип: личный кабинет не подключён";
      document.body.appendChild(t);
      setTimeout(function () { t.classList.remove("show"); setTimeout(function () { t.remove(); }, 300); }, 2200);
    }
  });

  updateCartBadge();
})();
