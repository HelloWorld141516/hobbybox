// Корзина и учебное оформление заказа: количество, расчёт суммы, подтверждение заказа
(function () {
  "use strict";

  HB_PRODUCTS.forEach(function (p) { p.link = "../product/" + p.slug + "/"; });

  var emptyCart = document.getElementById("emptyCart");
  var cartBlock = document.getElementById("cartBlock");
  var successBlock = document.getElementById("successBlock");
  var itemsBox = document.getElementById("cartItems");
  var deliverySelect = document.getElementById("fDelivery");

  var COURIER_PRICE = 390;
  var FREE_FROM = 3000;
  var BONUS_RATE = 0.10;

  function render() {
    var cart = window.HB.getCart();
    var ids = Object.keys(cart);

    if (!ids.length) {
      emptyCart.hidden = false;
      cartBlock.hidden = true;
      successBlock.hidden = true;
      return;
    }
    emptyCart.hidden = true;
    successBlock.hidden = true;
    cartBlock.hidden = false;

    itemsBox.innerHTML = ids.map(function (id) {
      var p = window.HB.byId(id);
      var qty = cart[id];
      return '<div class="cart-item" data-id="' + id + '">' +
        '<div class="tile" style="background:' + p.tileColor + '">' + p.emoji + "</div>" +
        "<div><div class=\"ci-name\"><a href=\"" + p.link + "\">" + p.title + "</a></div>" +
        '<div class="ci-meta">' + p.specType + " · " + p.playersLabel + " игроков · " + p.age + "+</div>" +
        '<div class="ci-meta" style="margin-top:6px"><span class="qty" style="transform:scale(.9);transform-origin:left">' +
        '<button type="button" data-minus="' + id + '" aria-label="Уменьшить">−</button>' +
        '<input type="text" value="' + qty + '" data-qty="' + id + '" inputmode="numeric" aria-label="Количество">' +
        '<button type="button" data-plus="' + id + '" aria-label="Увеличить">+</button></span></div></div>' +
        '<div class="ci-price">' + window.HB.money(p.price * qty) + "</div>" +
        '<button class="ci-remove" data-remove="' + id + '" aria-label="Удалить">✕</button>' +
        "</div>";
    }).join("");

    var count = 0, goods = 0;
    ids.forEach(function (id) { count += cart[id]; goods += window.HB.byId(id).price * cart[id]; });
    var delivery = deliveryCost(goods);
    var total = goods + delivery;

    document.getElementById("sumCount").textContent = count;
    document.getElementById("sumGoods").textContent = window.HB.money(goods);
    var deliveryText;
    if (delivery === 0) {
      deliveryText = deliverySelect.value === "pickup" ? "самовывоз — бесплатно" : "курьер / ПВЗ — бесплатно (от 3 000 ₽)";
    } else {
      deliveryText = window.HB.money(delivery);
    }
    document.getElementById("sumDelivery").textContent = deliveryText;
    document.getElementById("sumBonus").textContent = window.HB.money(Math.round(goods * BONUS_RATE));
    document.getElementById("sumTotal").textContent = window.HB.money(total);
  }

  function deliveryCost(goods) {
    var way = deliverySelect.value;
    if (way === "pickup") return 0;
    if (way === "courier") return goods >= FREE_FROM ? 0 : COURIER_PRICE;
    return goods >= FREE_FROM ? 0 : COURIER_PRICE; // ПВЗ: как курьер для прототипа
  }

  // Количество/удаление
  itemsBox.addEventListener("click", function (e) {
    var btn = e.target.closest("button");
    if (!btn) return;
    var cart = window.HB.getCart();
    var id;
    if ((id = btn.getAttribute("data-minus"))) window.HB.setQty(id, (cart[id] || 1) - 1);
    else if ((id = btn.getAttribute("data-plus"))) window.HB.setQty(id, (cart[id] || 0) + 1);
    else if ((id = btn.getAttribute("data-remove"))) window.HB.setQty(id, 0);
    render();
  });

  itemsBox.addEventListener("change", function (e) {
    var input = e.target.closest("[data-qty]");
    if (!input) return;
    var v = parseInt(input.value, 10);
    window.HB.setQty(input.getAttribute("data-qty"), isNaN(v) ? 0 : v);
    render();
  });

  deliverySelect.addEventListener("change", render);

  // Подтверждение заказа (учебный сценарий)
  document.getElementById("confirmOrder").addEventListener("click", function () {
    var name = document.getElementById("fName").value.trim();
    var phone = document.getElementById("fPhone").value.trim();
    var err = document.getElementById("formErr");
    if (!name || !phone) { err.style.display = "block"; return; }
    err.style.display = "none";

    var cart = window.HB.getCart();
    var ids = Object.keys(cart);
    var goods = 0, count = 0;
    ids.forEach(function (id) { count += cart[id]; goods += window.HB.byId(id).price * cart[id]; });
    var total = goods + deliveryCost(goods);
    var num = "HB-2026-" + String(Date.now()).slice(-6);

    window.hbTrack("purchase", {
      order_id: num,
      total: total,
      quantity: count,
      delivery: deliverySelect.value,
      names: ids.map(function (id) { return window.HB.byId(id).title; })
    });

    var ways = { pickup: "самовывоз — Невский пр., 1", courier: "курьер по СПб", pvz: "ПВЗ / почта" };
    document.getElementById("orderNum").textContent = num;
    document.getElementById("orderDetails").textContent =
      "Товаров: " + count + " на сумму " + window.HB.money(total) + " · " + ways[deliverySelect.value] +
      " · Администратор подтвердит заказ по телефону " + phone + ".";

    window.HB.clearCart();
    cartBlock.hidden = true;
    emptyCart.hidden = true;
    successBlock.hidden = false;
    window.scrollTo(0, 0);
  });

  render();
})();
