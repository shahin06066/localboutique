/* ==========================================================================
   app.js — Storefront behaviour
   01. shell injection (cart drawer + modal host)
   02. product rendering / shop filters / search
   03. quick view
   04. cart
   05. checkout & payment
   06. account
   07. contact form
   08. header, reveal, misc
   ========================================================================== */

(function () {
  "use strict";

  const T = window.TLB;
  const S = { category: "all", sort: "featured", query: "" };
  const sizeClassFor = { sm: "modal__panel--sm", md: "modal__panel--md" };

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    injectShell();
    renderFeatured();
    renderShop();
    renderTestimonials();
    renderFaqs();
    bindHeader();
    bindShopControls();
    bindCart();
    bindCheckout();
    bindAccount();
    bindContact();
    bindMisc();
    syncCartBadge();
    handleQueryString();
  }

  /* ======================================================================
     01. Shell
     ====================================================================== */
  function injectShell() {
    const shell = document.createElement("div");

    shell.innerHTML = `
      <div class="drawer" id="cartDrawer" aria-hidden="true">
        <div class="drawer__scrim" data-close-cart></div>
        <aside class="drawer__panel" role="dialog" aria-modal="true" aria-label="Shopping cart">
          <div class="drawer__head">
            <h2>Your cart <span class="badge badge--muted" data-cart-count-label>0</span></h2>
            <button class="icon-btn" type="button" data-close-cart aria-label="Close cart">${T.icon("close")}</button>
          </div>
          <div class="drawer__body" data-cart-body></div>
          <div class="drawer__foot" data-cart-foot hidden></div>
        </aside>
      </div>

      <div class="modal" id="siteModal" aria-hidden="true">
        <div class="modal__scrim" data-close-modal></div>
        <div class="modal__panel" data-modal-panel role="dialog" aria-modal="true">
          <button class="modal__close" type="button" data-close-modal aria-label="Close">${T.icon("close")}</button>
          <div class="modal__scroll" data-modal-body></div>
        </div>
      </div>
    `;
    while (shell.firstElementChild) document.body.appendChild(shell.firstElementChild);
  }

  /* ------------------------------- modal ------------------------------ */
  let modalOpen = false;

  function openModal(html, size) {
    const modal = document.getElementById("siteModal");
    const panel = modal.querySelector("[data-modal-panel]");
    panel.className = "modal__panel " + (sizeClassFor[size] || "");
    modal.querySelector("[data-modal-body]").innerHTML = html;
    modal.querySelector("[data-modal-body]").scrollTop = 0;
    modal.classList.add("is-open");
    modal.setAttribute("aria-hidden", "false");
    if (!modalOpen) T.lockScroll(true);
    modalOpen = true;
    const focusable = panel.querySelector("input, button, select, textarea, a[href]");
    if (focusable) setTimeout(() => focusable.focus({ preventScroll: true }), 60);
  }

  function closeModal() {
    const modal = document.getElementById("siteModal");
    if (!modal.classList.contains("is-open")) return;
    modal.classList.remove("is-open");
    modal.setAttribute("aria-hidden", "true");
    document.getElementById("cartDrawer").classList.remove("is-open");
    if (modalOpen) T.lockScroll(false);
    modalOpen = false;
  }

  document.addEventListener("click", (e) => {
    if (e.target.closest("[data-close-modal]")) closeModal();
    if (e.target.closest("[data-close-cart]")) closeCart();
  });

  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      closeCart();
      const nav = document.getElementById("primaryNav");
      if (nav) nav.classList.remove("is-open");
    }
  });

  /* ======================================================================
     02. Product rendering
     ====================================================================== */
  function discountPercent(p) {
    if (!p.compareAt || p.compareAt <= p.price) return 0;
    return Math.round(((p.compareAt - p.price) / p.compareAt) * 100);
  }

  function productCard(p) {
    const off = discountPercent(p);
    const badges = [];
    if (off) badges.push(`<span class="badge badge--sale">-${off}%</span>`);
    if (p.isNew) badges.push(`<span class="badge badge--new">New</span>`);
    if (p.stock === 0) badges.push(`<span class="badge badge--muted">Sold out</span>`);

    return `
      <article class="product-card reveal" data-product="${T.escape(p.id)}">
        <div class="product-card__media" data-quickview="${T.escape(p.id)}" role="button" tabindex="0"
             aria-label="View details for ${T.escape(p.title)}">
          <div class="product-card__badges">${badges.join("")}</div>
          <img src="${T.escape(p.image)}" alt="${T.escape(p.title)}" width="900" height="1125" loading="lazy" decoding="async">
          <div class="product-card__quick">
            <button type="button" data-quickview="${T.escape(p.id)}">Quick view</button>
          </div>
        </div>
        <div class="product-card__body">
          <span class="product-card__cat">${T.escape(T.categoryName(p.category))}</span>
          <h3 class="product-card__title">
            <a href="#product-${T.escape(p.id)}" data-quickview="${T.escape(p.id)}">${T.escape(p.title)}</a>
          </h3>
          <div class="product-card__price">
            <span class="now">${T.money(p.price)}</span>
            ${p.compareAt ? `<span class="was">${T.money(p.compareAt)}</span>` : ""}
            ${off ? `<span class="off">Save ${off}%</span>` : ""}
          </div>
          <div class="product-card__add">
            <button class="btn btn--ghost btn--block${p.stock === 0 ? "" : ""}" type="button"
                    data-add="${T.escape(p.id)}" ${p.stock === 0 ? "disabled" : ""}>
              ${p.stock === 0 ? "Sold out" : "Add to cart"}
            </button>
          </div>
        </div>
      </article>`;
  }

  function renderFeatured() {
    const host = document.querySelector("[data-featured-grid]");
    if (!host) return;
    const products = T.getProducts();
    const featured = products.filter((p) => p.featured).slice(0, 4);
    const list = featured.length ? featured : products.slice(0, 4);
    host.innerHTML = list.map(productCard).join("");
    observeReveals(host);
  }

  function filteredProducts() {
    let list = T.getProducts().slice();
    if (S.category !== "all") list = list.filter((p) => p.category === S.category);
    if (S.query) {
      const q = S.query.toLowerCase();
      list = list.filter((p) =>
        (p.title + " " + (p.description || "") + " " + T.categoryName(p.category)).toLowerCase().includes(q)
      );
    }
    switch (S.sort) {
      case "price-asc":
        list.sort((a, b) => a.price - b.price);
        break;
      case "price-desc":
        list.sort((a, b) => b.price - a.price);
        break;
      case "newest":
        list.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
        break;
      case "name":
        list.sort((a, b) => a.title.localeCompare(b.title));
        break;
      default:
        list.sort((a, b) => Number(b.featured) - Number(a.featured) || (b.createdAt || 0) - (a.createdAt || 0));
    }
    return list;
  }

  function renderShop() {
    const host = document.querySelector("[data-shop-grid]");
    if (!host) return;
    const list = filteredProducts();
    host.innerHTML = list.length
      ? list.map(productCard).join("")
      : `<div class="empty-state" style="grid-column:1/-1">
           <h3>No products match that search</h3>
           <p>Try a different word, or browse the full collection.</p>
           <button class="btn btn--ghost btn--sm" type="button" data-reset-filters>Reset filters</button>
         </div>`;

    const counter = document.querySelector("[data-result-count]");
    if (counter) {
      counter.textContent =
        list.length + (list.length === 1 ? " product" : " products") + (S.query ? ` for “${S.query}”` : "");
    }
    const clear = document.querySelector("[data-clear-search]");
    if (clear) clear.hidden = !S.query;
    observeReveals(host);
  }

  function renderTestimonials() {
    const host = document.querySelector("[data-testimonials]");
    if (!host) return;
    host.innerHTML = TESTIMONIALS.map((t) => {
      const initials = t.name.split(" ").map((w) => w[0]).join("").slice(0, 2);
      return `
        <figure class="quote reveal">
          <p>${T.escape(t.quote)}</p>
          <footer>
            <span class="avatar" aria-hidden="true">${T.escape(initials)}</span>
            <span>
              <cite>${T.escape(t.name)}</cite>
              <span class="stars" aria-label="5 out of 5 stars">★★★★★</span>
              <span class="product-card__cat">${T.escape(t.meta)}</span>
            </span>
          </footer>
        </figure>`;
    }).join("");
    observeReveals(host);
  }

  function renderFaqs() {
    const host = document.querySelector("[data-faqs]");
    if (!host) return;
    host.innerHTML = FAQS.map(
      (f) => `<details><summary>${T.escape(f.q)}</summary><p>${T.escape(f.a)}</p></details>`
    ).join("");
  }

  /* ======================================================================
     03. Quick view
     ====================================================================== */
  function openQuickView(id) {
    const p = T.productById(id);
    if (!p) return;
    const off = discountPercent(p);
    const sizes = (p.sizes && p.sizes.length ? p.sizes : ["One size"]).slice();
    const inStock = p.stock > 0;

    openModal(
      `
      <div class="qv">
        <div class="qv__media">
          <img src="${T.escape(p.image)}" alt="${T.escape(p.title)}" width="900" height="1125">
        </div>
        <div class="qv__body">
          <span class="product-card__cat">${T.escape(T.categoryName(p.category))}</span>
          <h2>${T.escape(p.title)}</h2>
          <div class="qv__price">
            <span class="now">${T.money(p.price)}</span>
            ${p.compareAt ? `<span class="was">${T.money(p.compareAt)}</span>` : ""}
            ${off ? `<span class="badge badge--sale">-${off}%</span>` : ""}
          </div>
          <div class="qv__meta">
            ${inStock ? `<span class="in-stock">In stock</span> · ${p.stock} available` : `<span class="out-stock">Sold out</span>`}
          </div>
          <p class="qv__desc">${T.escape(p.description || "")}</p>
          <form data-qv-form>
            ${
              sizes.length > 1
                ? `<span class="field"><span class="label">Size</span></span>
                   <div class="size-picker" role="group" aria-label="Choose a size">
                     ${sizes
                       .map(
                         (s, i) =>
                           `<button type="button" data-size="${T.escape(s)}" class="${
                             i === 0 ? "is-selected" : ""
                           }">${T.escape(s)}</button>`
                       )
                       .join("")}
                   </div>`
                : `<p class="qv__meta">One size</p>`
            }
            <span class="field"><span class="label">Quantity</span></span>
            <div class="qv__actions">
              <div class="qty">
                <button type="button" data-qv-minus aria-label="Decrease quantity">−</button>
                <span data-qv-qty>1</span>
                <button type="button" data-qv-plus aria-label="Increase quantity">+</button>
              </div>
              <button class="btn btn--accent" type="submit" ${inStock ? "" : "disabled"}>
                ${inStock ? "Add to cart" : "Sold out"}
              </button>
            </div>
          </form>
          <div class="qv__note">
            <span>${T.icon("truck")} Free local delivery over ${T.money(T.getSettings().shipping.freeOver)}</span>
            <span>${T.icon("refresh")} 7-day easy exchange</span>
            <span>${T.icon("card")} Card, mobile banking or Cash on Delivery</span>
          </div>
        </div>
      </div>`,
      "lg"
    );

    const panel = document.querySelector("#siteModal [data-modal-body]");
    let size = sizes[0];
    let qty = 1;

    panel.querySelectorAll("[data-size]").forEach((btn) => {
      btn.addEventListener("click", () => {
        panel.querySelectorAll("[data-size]").forEach((b) => b.classList.remove("is-selected"));
        btn.classList.add("is-selected");
        size = btn.dataset.size;
      });
    });
    panel.querySelector("[data-qv-minus]").addEventListener("click", () => {
      qty = Math.max(1, qty - 1);
      panel.querySelector("[data-qv-qty]").textContent = qty;
    });
    panel.querySelector("[data-qv-plus]").addEventListener("click", () => {
      qty += 1;
      panel.querySelector("[data-qv-qty]").textContent = qty;
    });
    panel.querySelector("[data-qv-form]").addEventListener("submit", (e) => {
      e.preventDefault();
      T.cart.add(p.id, size, qty);
      syncCartBadge();
      renderCart();
      closeModal();
      openCart();
      T.toast(`${p.title} added to your cart`);
    });
  }

  /* ======================================================================
     04. Cart
     ====================================================================== */
  function cartLines() {
    return T.cart.get().map((line) => {
      const p = T.productById(line.id);
      return Object.assign({}, line, { product: p, lineTotal: p.price * line.qty });
    });
  }

  function renderCart() {
    const body = document.querySelector("[data-cart-body]");
    const foot = document.querySelector("[data-cart-foot]");
    if (!body || !foot) return;
    const lines = cartLines();
    const settings = T.getSettings().shipping;

    if (!lines.length) {
      body.innerHTML = `
        <div class="cart-empty">
          ${T.icon("bag")}
          <h3>Your cart is empty</h3>
          <p>Add a few favourites and they will show up here.</p>
          <a class="btn btn--ghost btn--sm" href="#shop" data-close-cart>Browse the collection</a>
        </div>`;
      foot.hidden = true;
      return;
    }

    body.innerHTML = lines
      .map(
        (line, i) => `
      <div class="cart-line">
        <img src="${T.escape(line.product.image)}" alt="${T.escape(line.product.title)}" width="72" height="90">
        <div>
          <div class="cart-line__title">${T.escape(line.product.title)}</div>
          <div class="cart-line__variant">${T.escape(line.size)} · ${T.escape(T.categoryName(line.product.category))}</div>
          <div class="cart-line__bottom">
            <div class="qty">
              <button type="button" data-cart-minus="${i}" aria-label="Decrease quantity">−</button>
              <span>${line.qty}</span>
              <button type="button" data-cart-plus="${i}" aria-label="Increase quantity">+</button>
            </div>
          </div>
        </div>
        <div class="cart-line__price">
          ${T.money(line.lineTotal)}
          <div><button class="cart-line__remove" type="button" data-cart-remove="${i}">Remove</button></div>
        </div>
      </div>`
      )
      .join("");

    const subtotal = T.cart.subtotal();
    const remaining = Math.max(0, settings.freeOver - subtotal);
    foot.hidden = false;
    foot.innerHTML = `
      ${remaining > 0 ? `<p class="free-ship-note">Add ${T.money(remaining)} more for free local delivery.</p>` : `<p class="free-ship-note">Free local delivery unlocked 🎉</p>`}
      <div class="cart-summary">
        <div><span>Subtotal</span><span>${T.money(subtotal)}</span></div>
        <div><span>Delivery</span><span>Calculated at checkout</span></div>
        <div class="total"><span>Total</span><span>${T.money(subtotal)}</span></div>
      </div>
      <button class="btn btn--accent btn--block" type="button" data-checkout>Checkout</button>
      <p style="font-size:.74rem;color:var(--ink-3);text-align:center;margin:10px 0 0">
        Secure checkout · Cash on Delivery available
      </p>`;
  }

  function bindCart() {
    document.addEventListener("click", (e) => {
      const addBtn = e.target.closest("[data-add]");
      if (addBtn) {
        const p = T.productById(addBtn.dataset.add);
        if (p) {
          T.cart.add(p.id);
          syncCartBadge();
          renderCart();
          openCart();
          T.toast(`${p.title} added to your cart`);
        }
        return;
      }

      if (e.target.closest("[data-cart-open]")) {
        e.preventDefault();
        openCart();
        return;
      }

      const minus = e.target.closest("[data-cart-minus]");
      if (minus) {
        const i = Number(minus.dataset.cartMinus);
        const lines = T.cart.get();
        T.cart.setQty(i, (lines[i] ? lines[i].qty : 1) - 1);
        syncCartBadge();
        renderCart();
        return;
      }

      const plus = e.target.closest("[data-cart-plus]");
      if (plus) {
        const i = Number(plus.dataset.cartPlus);
        const lines = T.cart.get();
        T.cart.setQty(i, (lines[i] ? lines[i].qty : 0) + 1);
        syncCartBadge();
        renderCart();
        return;
      }

      const remove = e.target.closest("[data-cart-remove]");
      if (remove) {
        T.cart.remove(Number(remove.dataset.cartRemove));
        syncCartBadge();
        renderCart();
        T.toast("Item removed from cart");
        return;
      }
    });
  }

  function openCart() {
    renderCart();
    const drawer = document.getElementById("cartDrawer");
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    if (!modalOpen) T.lockScroll(true);
    modalOpen = true;
  }

  function closeCart() {
    const drawer = document.getElementById("cartDrawer");
    if (!drawer || !drawer.classList.contains("is-open")) return;
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
    const modalStillOpen = document.getElementById("siteModal").classList.contains("is-open");
    if (!modalStillOpen) {
      T.lockScroll(false);
      modalOpen = false;
    }
  }

  function syncCartBadge() {
    const count = T.cart.count();
    document.querySelectorAll("[data-cart-count]").forEach((el) => {
      el.textContent = count;
      el.dataset.empty = count === 0 ? "true" : "false";
    });
    document.querySelectorAll("[data-cart-count-label]").forEach((el) => {
      el.textContent = count + (count === 1 ? " item" : " items");
    });
  }

  /* ======================================================================
     05. Checkout
     ====================================================================== */
  function bindCheckout() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-checkout]")) openCheckout();
    });
  }

  function checkoutSummaryHTML(method, subtotal) {
    const fee = T.cart.shippingFor(method, subtotal);
    return `
      <div class="order-total-line"><span>Subtotal</span><span>${T.money(subtotal)}</span></div>
      <div class="order-total-line"><span>Delivery</span><span>${fee === 0 ? "Free" : T.money(fee)}</span></div>
      <div class="order-total-line order-total-line--grand"><span>Total</span><span>${T.money(subtotal + fee)}</span></div>`;
  }

  function openCheckout() {
    const lines = cartLines();
    if (!lines.length) {
      T.toast("Your cart is empty");
      return;
    }
    const user = T.user.get();
    const subtotal = T.cart.subtotal();
    const settings = T.getSettings().shipping;

    openModal(
      `
      <form class="checkout" data-checkout-form novalidate>
        <h2>Checkout</h2>
        <p class="lede">Almost there — tell us where to send your order.</p>
        <div class="form-status" data-form-status></div>

        <fieldset>
          <legend>1 · Your details</legend>
          <div class="field-row">
            <label class="field"><span class="label">Full name *</span>
              <input type="text" name="name" autocomplete="name" required value="${user ? T.escape(user.name) : ""}">
              <span class="error">Please enter your full name.</span>
            </label>
            <label class="field"><span class="label">Phone number *</span>
              <input type="tel" name="phone" autocomplete="tel" required placeholder="+1 (601) 555-0000">
              <span class="error">A phone number helps us deliver.</span>
            </label>
          </div>
          <label class="field"><span class="label">Email address</span>
            <input type="email" name="email" autocomplete="email" value="${user ? T.escape(user.email) : ""}">
            <span class="hint">For your order confirmation (optional).</span>
          </label>
        </fieldset>

        <fieldset>
          <legend>2 · Delivery</legend>
          <label class="field"><span class="label">Street address *</span>
            <input type="text" name="address" autocomplete="street-address" required>
            <span class="error">Please enter your delivery address.</span>
          </label>
          <div class="field-row">
            <label class="field"><span class="label">City *</span>
              <input type="text" name="city" autocomplete="address-level2" required>
              <span class="error">Required.</span>
            </label>
            <label class="field"><span class="label">State / ZIP</span>
              <input type="text" name="zip" autocomplete="address-level1 postal-code">
            </label>
          </div>
          <div class="pay-options" data-delivery-options>
            ${DELIVERY_METHODS.map((m, i) => {
              const fee = T.cart.shippingFor(m.id, subtotal);
              return `
              <label class="pay-option ${i === 0 ? "is-selected" : ""}">
                <input type="radio" name="delivery" value="${m.id}" ${i === 0 ? "checked" : ""}>
                <span class="pay-option__text">
                  <strong>${m.label}</strong>
                  <small>${m.note}</small>
                </span>
                <span class="pay-option__icons"><span>${fee === 0 ? "Free" : T.money(fee)}</span></span>
              </label>`;
            }).join("")}
          </div>
          <p class="hint">Local delivery is free on orders over ${T.money(settings.freeOver)}.</p>
        </fieldset>

        <fieldset>
          <legend>3 · Payment</legend>
          <div class="pay-options" data-pay-options>
            <label class="pay-option is-selected">
              <input type="radio" name="payment" value="card" checked>
              <span class="pay-option__text">
                <strong>Credit / Debit card</strong>
                <small>Visa, Mastercard, Amex</small>
              </span>
              <span class="pay-option__icons"><span>VISA</span><span>MC</span><span>AMEX</span></span>
            </label>
            <label class="pay-option">
              <input type="radio" name="payment" value="mobile">
              <span class="pay-option__text">
                <strong>Mobile banking</strong>
                <small>bKash · Nagad · Rocket</small>
              </span>
              <span class="pay-option__icons"><span>MOBILE</span></span>
            </label>
            <label class="pay-option">
              <input type="radio" name="payment" value="cod">
              <span class="pay-option__text">
                <strong>Cash on Delivery</strong>
                <small>Pay when your order arrives</small>
              </span>
              <span class="pay-option__icons"><span>COD</span></span>
            </label>
          </div>

          <div class="card-fields" data-card-fields>
            <p class="card-fields__hint">
              ${T.icon("lock")}
              <span><strong>Demo mode.</strong> No real card is charged. Use 4242 4242 4242 4242 to simulate an approved payment.</span>
            </p>
            <label class="field"><span class="label">Card number</span>
              <input type="text" name="cardNumber" inputmode="numeric" placeholder="4242 4242 4242 4242" data-card-number>
              <span class="error">Enter a valid card number.</span>
            </label>
            <div class="field-row">
              <label class="field"><span class="label">Expiry</span>
                <input type="text" name="cardExpiry" inputmode="numeric" placeholder="MM / YY" data-card-expiry>
                <span class="error">Enter a valid expiry.</span>
              </label>
              <label class="field"><span class="label">CVC</span>
                <input type="text" name="cardCvc" inputmode="numeric" placeholder="123" maxlength="4" data-card-cvc>
                <span class="error">3–4 digits.</span>
              </label>
            </div>
            <label class="field" style="margin-bottom:0"><span class="label">Name on card</span>
              <input type="text" name="cardName" autocomplete="cc-name">
            </label>
          </div>

          <div class="card-fields" data-mobile-fields hidden>
            <p class="card-fields__hint">${T.icon("phone")}<span>We will send a payment request to this number.</span></p>
            <label class="field" style="margin-bottom:0"><span class="label">Mobile banking number</span>
              <input type="tel" name="mobileNumber" placeholder="01XXX-XXXXXX" data-mobile-number>
            </label>
          </div>

          <label class="field"><span class="label">Order notes</span>
            <textarea name="notes" rows="2" placeholder="Delivery instructions, gift note, size question…"></textarea>
          </label>
        </fieldset>

        <div data-checkout-summary>${checkoutSummaryHTML("local", subtotal)}</div>

        <button class="btn btn--accent btn--block" type="submit" data-place-order style="margin-top:16px">
          Place order · ${T.money(subtotal)}
        </button>
        <p style="font-size:.74rem;color:var(--ink-3);text-align:center;margin-top:10px">
          By placing this order you agree to our exchange policy.
        </p>
      </form>`,
      "md"
    );

    const form = document.querySelector("[data-checkout-form]");
    const cardFields = form.querySelector("[data-card-fields]");
    const mobileFields = form.querySelector("[data-mobile-fields]");
    const summary = form.querySelector("[data-checkout-summary]");
    const submitBtn = form.querySelector("[data-place-order]");
    const status = form.querySelector("[data-form-status]");

    function currentMethod() {
      const checked = form.querySelector('input[name="payment"]:checked');
      return checked ? checked.value : "card";
    }
    function currentDelivery() {
      const checked = form.querySelector('input[name="delivery"]:checked');
      return checked ? checked.value : "local";
    }
    function refreshSummary() {
      summary.innerHTML = checkoutSummaryHTML(currentDelivery(), subtotal);
      const total = subtotal + T.cart.shippingFor(currentDelivery(), subtotal);
      submitBtn.textContent = "Place order · " + T.money(total);
    }

    form.querySelectorAll('input[name="payment"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        form.querySelectorAll("[data-pay-options] .pay-option").forEach((l) => l.classList.remove("is-selected"));
        radio.closest(".pay-option").classList.add("is-selected");
        const method = currentMethod();
        cardFields.hidden = method !== "card";
        mobileFields.hidden = method !== "mobile";
      });
    });

    form.querySelectorAll('input[name="delivery"]').forEach((radio) => {
      radio.addEventListener("change", () => {
        form.querySelectorAll("[data-delivery-options] .pay-option").forEach((l) => l.classList.remove("is-selected"));
        radio.closest(".pay-option").classList.add("is-selected");
        refreshSummary();
      });
    });

    const numberInput = form.querySelector("[data-card-number]");
    const expiryInput = form.querySelector("[data-card-expiry]");
    if (numberInput) {
      numberInput.addEventListener("input", () => {
        numberInput.value = window.PaymentGateway.formatCardNumber(numberInput.value);
      });
    }
    if (expiryInput) {
      expiryInput.addEventListener("input", () => {
        expiryInput.value = window.PaymentGateway.formatExpiry(expiryInput.value);
      });
    }

    form.addEventListener("submit", async (e) => {
      e.preventDefault();
      status.className = "form-status";
      form.querySelectorAll(".field").forEach((f) => f.classList.remove("has-error"));

      // --- validate contact + address
      const required = ["name", "phone", "address", "city"];
      let firstBad = null;
      required.forEach((name) => {
        const input = form.querySelector(`[name="${name}"]`);
        if (!input) return;
        if (!input.value.trim()) {
          input.closest(".field").classList.add("has-error");
          firstBad = firstBad || input;
        }
      });

      const method = currentMethod();
      let details = {};
      if (method === "card") {
        const number = form.querySelector("[data-card-number]");
        const expiry = form.querySelector("[data-card-expiry]");
        const cvc = form.querySelector("[data-card-cvc]");
        if (!window.PaymentGateway.luhn(number.value)) {
          number.closest(".field").classList.add("has-error");
          firstBad = firstBad || number;
        }
        if (!window.PaymentGateway.validExpiry(expiry.value)) {
          expiry.closest(".field").classList.add("has-error");
          firstBad = firstBad || expiry;
        }
        if (!/^\d{3,4}$/.test(cvc.value.trim())) {
          cvc.closest(".field").classList.add("has-error");
          firstBad = firstBad || cvc;
        }
        details = {
          number: number.value,
          expiry: expiry.value,
          cvc: cvc.value.trim(),
          name: form.querySelector('[name="cardName"]').value
        };
      } else if (method === "mobile") {
        const mobile = form.querySelector("[data-mobile-number]");
        if (String(mobile.value).replace(/\D/g, "").length < 10) {
          mobile.closest(".field").classList.add("has-error");
          firstBad = firstBad || mobile;
        }
        details = { mobile: mobile.value };
      }

      if (firstBad) {
        status.className = "form-status is-error";
        status.textContent = "Please check the highlighted fields and try again.";
        firstBad.focus();
        return;
      }

      // --- charge
      const delivery = currentDelivery();
      const shipping = T.cart.shippingFor(delivery, subtotal);
      const total = subtotal + shipping;
      submitBtn.disabled = true;
      submitBtn.textContent = "Processing payment…";

      const result = await window.PaymentGateway.pay({ method: method, amount: total, details: details });

      if (!result.ok) {
        submitBtn.disabled = false;
        refreshSummary();
        status.className = "form-status is-error";
        status.textContent = result.message;
        return;
      }

      const order = {
        id: T.orders.nextNumber(),
        createdAt: Date.now(),
        status: "New",
        customer: {
          name: form.querySelector('[name="name"]').value.trim(),
          phone: form.querySelector('[name="phone"]').value.trim(),
          email: form.querySelector('[name="email"]').value.trim()
        },
        address: {
          address: form.querySelector('[name="address"]').value.trim(),
          city: form.querySelector('[name="city"]').value.trim(),
          zip: form.querySelector('[name="zip"]').value.trim()
        },
        delivery: delivery,
        items: lines.map((l) => ({
          id: l.id,
          title: l.product.title,
          size: l.size,
          qty: l.qty,
          price: l.product.price
        })),
        subtotal: subtotal,
        shipping: shipping,
        total: total,
        notes: form.querySelector('[name="notes"]').value.trim(),
        payment: {
          method: result.method,
          label: window.PaymentGateway.methods[result.method].label,
          reference: result.reference,
          brand: result.brand,
          last4: result.last4,
          status: "Authorised"
        }
      };

      T.orders.add(order);
      T.cart.clear();
      syncCartBadge();
      renderCart();
      showConfirmation(order);
    });
  }

  function showConfirmation(order) {
    closeCart();
    const deliveryLabel = (DELIVERY_METHODS.find((m) => m.id === order.delivery) || DELIVERY_METHODS[0]).label;
    openModal(
      `
      <div class="confirmation">
        <div class="confirmation__icon">${T.icon("check")}</div>
        <span class="eyebrow" style="justify-content:center">Order confirmed</span>
        <h2>Thank you, ${T.escape(order.customer.name.split(" ")[0])}!</h2>
        <p class="lede" style="margin:0 auto 6px">
          Your order <span class="order-no">${T.escape(order.id)}</span> has been received.
          We will call you on ${T.escape(order.customer.phone)} to confirm delivery.
        </p>
        <div class="confirmation__box">
          ${order.items
            .map(
              (i) =>
                `<div><span>${i.qty} × ${T.escape(i.title)} <small style="color:var(--ink-3)">(${T.escape(i.size)})</small></span><span>${T.money(i.price * i.qty)}</span></div>`
            )
            .join("")}
          <div><span>Delivery</span><span>${T.escape(deliveryLabel)}</span></div>
          <div><span>Payment</span><span>${T.escape(order.payment.label)}${order.payment.last4 ? " ···· " + T.escape(order.payment.last4) : ""}</span></div>
          <div style="border-top:1px solid var(--line);margin-top:8px;padding-top:10px;font-weight:700;color:var(--ink)">
            <span>Total paid</span><span>${T.money(order.total)}</span>
          </div>
        </div>
        <p style="font-size:.82rem;color:var(--ink-3)">
          ${T.escape(SITE.address.full)} · ${T.escape(SITE.hours)}
        </p>
        <div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">
          <a class="btn btn--ghost btn--sm" href="index.html#shop" data-close-modal>Continue shopping</a>
          <button class="btn btn--sm" type="button" data-open-account>View my orders</button>
        </div>
      </div>`,
      "md"
    );
  }

  /* ======================================================================
     06. Account
     ====================================================================== */
  function bindAccount() {
    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-open-account]")) {
        e.preventDefault();
        openAccount();
      }
    });
    syncAccountButton();
  }

  function syncAccountButton() {
    const user = T.user.get();
    document.querySelectorAll("[data-account-label]").forEach((el) => {
      el.textContent = user ? user.name.split(" ")[0] : "";
      el.hidden = !user;
    });
  }

  function openAccount() {
    const user = T.user.get();
    if (user) {
      const mine = T.orders
        .get()
        .filter((o) => (o.customer.email && user.email && o.customer.email.toLowerCase() === user.email.toLowerCase()) ||
          o.customer.phone === user.phone);
      openModal(
        `
        <div class="checkout">
          <span class="eyebrow">Your account</span>
          <h2>Hi, ${T.escape(user.name.split(" ")[0])}</h2>
          <p class="lede">${T.escape(user.email || user.phone || "")}</p>
          <h3 style="font-size:1rem;font-family:var(--font-body);font-weight:700;margin:22px 0 12px">Order history</h3>
          <div class="order-history">
            ${
              mine.length
                ? mine
                    .map(
                      (o) => `<div class="order-history__item">
                        <strong>${T.escape(o.id)} · ${T.money(o.total)}</strong>
                        <small>${T.dateLabel(o.createdAt)} · ${T.escape(o.payment.label)} · ${T.escape(o.status)}</small>
                      </div>`
                    )
                    .join("")
                : `<p style="font-size:.9rem;color:var(--ink-3)">No orders yet — your first one will appear here.</p>`
            }
          </div>
          <div style="display:flex;gap:10px;margin-top:22px;flex-wrap:wrap">
            <a class="btn btn--ghost btn--sm" href="index.html#shop" data-close-modal>Start shopping</a>
            <button class="btn btn--sm" type="button" data-sign-out>Sign out</button>
          </div>
        </div>`,
        "md"
      );
      document.querySelector("[data-sign-out]").addEventListener("click", () => {
        T.user.clear();
        syncAccountButton();
        closeModal();
        T.toast("You have been signed out");
      });
      return;
    }

    openModal(
      `
      <div class="checkout">
        <span class="eyebrow">Account</span>
        <h2>Sign in to your account</h2>
        <p class="lede">Track your orders and check out faster next time. No password needed on this demo store.</p>
        <form data-account-form novalidate>
          <div class="form-status" data-account-status></div>
          <label class="field"><span class="label">Full name *</span>
            <input type="text" name="name" autocomplete="name" required>
            <span class="error">Please enter your name.</span>
          </label>
          <div class="field-row">
            <label class="field"><span class="label">Email address</span>
              <input type="email" name="email" autocomplete="email" placeholder="you@example.com">
            </label>
            <label class="field"><span class="label">Phone number</span>
              <input type="tel" name="phone" autocomplete="tel" placeholder="+1 (601) 555-0000">
            </label>
          </div>
          <button class="btn btn--accent btn--block" type="submit">Continue</button>
        </form>
        <p style="font-size:.76rem;color:var(--ink-3);margin-top:14px;text-align:center">
          Your details stay in this browser — nothing is sent to a server.
        </p>
      </div>`,
      "sm"
    );

    const form = document.querySelector("[data-account-form]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const name = form.querySelector('[name="name"]');
      const email = form.querySelector('[name="email"]');
      const phone = form.querySelector('[name="phone"]');
      if (!name.value.trim()) {
        name.closest(".field").classList.add("has-error");
        name.focus();
        return;
      }
      T.user.set({
        name: name.value.trim(),
        email: email.value.trim(),
        phone: phone.value.trim()
      });
      syncAccountButton();
      closeModal();
      T.toast("Welcome to The Local Boutique, " + name.value.trim().split(" ")[0] + "!");
    });
  }

  /* ======================================================================
     07. Contact form (About page)
     ====================================================================== */
  function bindContact() {
    const form = document.querySelector("[data-contact-form]");
    if (!form) return;
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = form.querySelector("[data-contact-status]");
      form.querySelectorAll(".field").forEach((f) => f.classList.remove("has-error"));

      const name = form.querySelector('[name="name"]');
      const phone = form.querySelector('[name="phone"]');
      const message = form.querySelector('[name="message"]');
      let bad = null;
      if (!name.value.trim()) { name.closest(".field").classList.add("has-error"); bad = bad || name; }
      if (!phone.value.trim()) { phone.closest(".field").classList.add("has-error"); bad = bad || phone; }
      if (!message.value.trim()) { message.closest(".field").classList.add("has-error"); bad = bad || message; }
      if (bad) {
        status.className = "form-status is-error";
        status.textContent = "Please fill in your name, phone number and message.";
        bad.focus();
        return;
      }

      T.messages.add({
        id: "MSG-" + Date.now().toString(36).toUpperCase(),
        name: name.value.trim(),
        phone: phone.value.trim(),
        email: form.querySelector('[name="email"]').value.trim(),
        message: message.value.trim(),
        createdAt: Date.now()
      });

      status.className = "form-status is-success";
      status.textContent =
        "Thank you, " + name.value.trim().split(" ")[0] + "! Your message is in — we usually reply within one business day.";
      form.reset();
      T.toast("Message sent. We will be in touch soon.");
    });
  }

  /* ======================================================================
     08. Header, shop controls, misc
     ====================================================================== */
  function bindHeader() {
    const header = document.querySelector(".site-header");
    const onScroll = () => {
      if (!header) return;
      header.classList.toggle("is-stuck", window.scrollY > 8);
    };
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });

    const toggle = document.querySelector("[data-menu-toggle]");
    const nav = document.getElementById("primaryNav");
    if (toggle && nav) {
      toggle.addEventListener("click", () => nav.classList.toggle("is-open"));
      nav.addEventListener("click", (e) => {
        if (e.target.matches("a")) nav.classList.remove("is-open");
      });
    }

    document.querySelectorAll("[data-search-form]").forEach((form) => {
      const input = form.querySelector("input[type='search']");
      if (!input) return;
      form.addEventListener("submit", (e) => {
        e.preventDefault();
        const q = input.value.trim();
        const shop = document.querySelector("[data-shop-grid]");
        if (shop) {
          S.query = q;
          renderShop();
          document.getElementById("shop").scrollIntoView({ behavior: "smooth", block: "start" });
        } else {
          window.location.href = "index.html" + (q ? "?search=" + encodeURIComponent(q) : "") + "#shop";
        }
      });
      if (document.querySelector("[data-shop-grid]")) {
        let timer;
        input.addEventListener("input", () => {
          clearTimeout(timer);
          timer = setTimeout(() => {
            S.query = input.value.trim();
            renderShop();
          }, 220);
        });
      }
    });

    document.querySelectorAll("[data-year]").forEach((el) => (el.textContent = new Date().getFullYear()));
  }

  function bindShopControls() {
    const chips = document.querySelectorAll("[data-filter]");
    chips.forEach((chip) => {
      chip.addEventListener("click", () => {
        S.category = chip.dataset.filter;
        chips.forEach((c) => c.classList.toggle("is-active", c === chip));
        renderShop();
      });
    });

    const sort = document.querySelector("[data-sort]");
    if (sort) {
      sort.addEventListener("change", () => {
        S.sort = sort.value;
        renderShop();
      });
    }

    document.querySelectorAll("[data-cat-link]").forEach((link) => {
      link.addEventListener("click", (e) => {
        const cat = link.dataset.catLink;
        if (!document.querySelector("[data-shop-grid]")) return;
        e.preventDefault();
        S.category = cat;
        document.querySelectorAll("[data-filter]").forEach((c) => {
          c.classList.toggle("is-active", c.dataset.filter === cat);
        });
        renderShop();
        document.getElementById("shop").scrollIntoView({ behavior: "smooth", block: "start" });
      });
    });

    document.addEventListener("click", (e) => {
      if (e.target.closest("[data-reset-filters]")) {
        S.category = "all";
        S.query = "";
        document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("is-active", c.dataset.filter === "all"));
        document.querySelectorAll("[data-search-form] input").forEach((i) => (i.value = ""));
        renderShop();
      }

      const qv = e.target.closest("[data-quickview]");
      if (qv) {
        e.preventDefault();
        openQuickView(qv.dataset.quickview);
        return;
      }

      if (e.target.closest("[data-clear-search]")) {
        S.query = "";
        document.querySelectorAll("[data-search-form] input").forEach((i) => (i.value = ""));
        renderShop();
      }

      const shopLink = e.target.closest('a[href="#shop"]');
      if (shopLink) {
        const grid = document.querySelector("[data-shop-grid]");
        if (grid) {
          e.preventDefault();
          closeCart();
          document.getElementById("shop").scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }
    });

    document.addEventListener("keydown", (e) => {
      if (e.key !== "Enter" && e.key !== " ") return;
      const target = e.target.closest(".product-card__media[data-quickview]");
      if (target) {
        e.preventDefault();
        openQuickView(target.dataset.quickview);
      }
    });
  }

  function handleQueryString() {
    const params = new URLSearchParams(window.location.search);
    const search = params.get("search");
    if (search) {
      S.query = search;
      document.querySelectorAll("[data-search-form] input").forEach((i) => (i.value = search));
      renderShop();
    }
    const cat = params.get("category");
    if (cat) {
      S.category = cat;
      document.querySelectorAll("[data-filter]").forEach((c) => c.classList.toggle("is-active", c.dataset.filter === cat));
      renderShop();
    }
  }

  function observeReveals(root) {
    const nodes = (root || document).querySelectorAll(".reveal:not(.is-in)");
    if (!nodes.length) return;
    if (!("IntersectionObserver" in window)) {
      nodes.forEach((n) => n.classList.add("is-in"));
      return;
    }
    const io = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-in");
            io.unobserve(entry.target);
          }
        });
      },
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
    nodes.forEach((n) => io.observe(n));
    // Safety net: never leave content hidden if the observer does not fire
    // (e.g. print, unusual browsers, or a page restored from the bfcache).
    setTimeout(() => nodes.forEach((n) => n.classList.add("is-in")), 2500);
  }

  function bindMisc() {
    observeReveals(document);
    // keep every open page in sync with admin edits made in another tab
    document.addEventListener("tlb:change", (e) => {
      if (e.detail.key === T.KEYS.products) {
        renderFeatured();
        renderShop();
      }
      if (e.detail.key === T.KEYS.cart) {
        syncCartBadge();
        renderCart();
      }
    });
    window.addEventListener("storage", () => {
      renderFeatured();
      renderShop();
      syncCartBadge();
      renderCart();
      syncAccountButton();
    });
    renderCart();
  }
})();
