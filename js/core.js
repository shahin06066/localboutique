/* ==========================================================================
   core.js — Shared state, storage and small UI helpers.
   Loaded on every page before app.js / admin.js.
   Exposes a single global: window.TLB
   ========================================================================== */

(function () {
  "use strict";

  const KEYS = {
    products: "tlb_products_v2",
    cart: "tlb_cart_v1",
    orders: "tlb_orders_v1",
    settings: "tlb_settings_v1",
    user: "tlb_user_v1",
    admin: "tlb_admin_session_v1",
    messages: "tlb_messages_v1"
  };

  /* --- safe storage (falls back to memory if localStorage is blocked) --- */
  const memory = {};
  function read(key, fallback) {
    try {
      const raw = localStorage.getItem(key);
      if (raw === null) return fallback;
      return JSON.parse(raw);
    } catch (err) {
      return key in memory ? memory[key] : fallback;
    }
  }
  function write(key, value) {
    memory[key] = value;
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch (err) {
      /* private mode / quota — memory fallback keeps the session working */
    }
    document.dispatchEvent(new CustomEvent("tlb:change", { detail: { key } }));
    return value;
  }

  /* ---------------------------- formatting ---------------------------- */
  function money(amount) {
    const n = Number(amount) || 0;
    return "$" + n.toFixed(2);
  }

  function escapeHTML(str) {
    return String(str == null ? "" : str).replace(/[&<>"']/g, (c) => {
      return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
    });
  }

  function dateLabel(ts) {
    const d = ts ? new Date(ts) : new Date();
    return d.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });
  }

  function categoryName(id) {
    const c = CATEGORIES.find((c) => c.id === id);
    return c ? c.name : id;
  }

  /* ------------------------------ icons ------------------------------- */
  const ICONS = {
    search:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/></svg>',
    user:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><circle cx="12" cy="8" r="3.6"/><path d="M4.5 20a7.5 7.5 0 0115 0"/></svg>',
    bag:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M6 8h12l-1 12H7L6 8z"/><path d="M9 8V6a3 3 0 016 0v2"/></svg>',
    menu:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M3 6h18M3 12h18M3 18h18"/></svg>',
    close:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    arrow:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
    check:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6L9 17l-5-5"/></svg>',
    pin:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s7-5.4 7-11a7 7 0 10-14 0c0 5.6 7 11 7 11z"/><circle cx="12" cy="10" r="2.6"/></svg>',
    sparkle:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3z"/></svg>',
    truck:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M3 7h10v9H3zM13 11h4l4 3v2h-8z"/><circle cx="7" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/></svg>',
    refresh:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M20 12a8 8 0 10-2.6 5.9"/><path d="M20 5v5h-5"/></svg>',
    phone:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M6 3h3l2 5-2.5 1.5a12 12 0 006 6L16 13l5 2v3a2 2 0 01-2.2 2A17 17 0 014 5.2A2 2 0 016 3z"/></svg>',
    mail:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3.5 6.5L12 13l8.5-6.5"/></svg>',
    clock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/></svg>',
    card:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="2.5" y="5.5" width="19" height="13" rx="2.5"/><path d="M2.5 10h19"/></svg>',
    lock:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><rect x="5" y="10" width="14" height="10" rx="2"/><path d="M8.5 10V7.5a3.5 3.5 0 017 0V10"/></svg>',
    shield:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l7 3v5.5c0 4.6-3 7.9-7 9.5-4-1.6-7-4.9-7-9.5V6l7-3z"/><path d="M9.2 12.2l2 2 3.6-3.8"/></svg>',
    facebook:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="M14.5 8.5h2.5V5.5h-2.5a4 4 0 00-4 4v2H8v3h2.5V21h3v-6.5H16l.5-3h-3v-1.6a1.4 1.4 0 011-1.4z"/></svg>',
    instagram:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="12" r="3.6"/><circle cx="17" cy="7" r="1"/></svg>',
    whatsapp:
      '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M4 20l1.3-3.6A8 8 0 1112 20a8 8 0 01-3.9-1L4 20z"/><path d="M9 9.5c0 3 2.5 5.5 5.5 5.5.8 0 1.3-.7 1.1-1.4l-.3-1-1.6.6-1.9-1.9.6-1.6-1-.3c-.7-.2-1.4.3-1.4 1.1z"/></svg>'
  };

  function icon(name) {
    return ICONS[name] || "";
  }

  /* ---------------------------- products ------------------------------ */
  function getProducts() {
    const list = read(KEYS.products, null);
    if (!Array.isArray(list) || !list.length) return SEED_PRODUCTS.slice();
    return list;
  }
  function saveProducts(list) {
    write(KEYS.products, list);
    return list;
  }
  function productById(id) {
    return getProducts().find((p) => p.id === id) || null;
  }
  function resetProducts() {
    try { localStorage.removeItem(KEYS.products); } catch (e) {}
    delete memory[KEYS.products];
    document.dispatchEvent(new CustomEvent("tlb:change", { detail: { key: KEYS.products } }));
    return SEED_PRODUCTS.slice();
  }

  /* ---------------------------- settings ------------------------------ */
  function getSettings() {
    const stored = read(KEYS.settings, {}) || {};
    return {
      shipping: Object.assign({}, DEFAULT_SETTINGS.shipping, stored.shipping || {}),
      admin: Object.assign({}, DEFAULT_SETTINGS.admin, stored.admin || {})
    };
  }
  function saveSettings(patch) {
    const next = Object.assign(getSettings(), patch);
    write(KEYS.settings, next);
    return next;
  }

  /* ------------------------------ cart -------------------------------- */
  function getCart() {
    const cart = read(KEYS.cart, []);
    return Array.isArray(cart) ? cart.filter((l) => productById(l.id)) : [];
  }
  function saveCart(lines) {
    write(KEYS.cart, lines);
    return lines;
  }
  function addToCart(id, size, qty) {
    const product = productById(id);
    if (!product) return getCart();
    const chosen = size || (product.sizes && product.sizes[0]) || "One size";
    const amount = Math.max(1, Number(qty) || 1);
    const lines = getCart();
    const existing = lines.find((l) => l.id === id && l.size === chosen);
    if (existing) existing.qty += amount;
    else lines.push({ id: id, size: chosen, qty: amount });
    return saveCart(lines);
  }
  function setLineQty(index, qty) {
    const lines = getCart();
    if (!lines[index]) return lines;
    lines[index].qty = Math.max(0, Number(qty) || 0);
    return saveCart(lines.filter((l) => l.qty > 0));
  }
  function removeLine(index) {
    const lines = getCart();
    lines.splice(index, 1);
    return saveCart(lines);
  }
  function clearCart() {
    return saveCart([]);
  }
  function cartCount() {
    return getCart().reduce((sum, l) => sum + l.qty, 0);
  }
  function cartSubtotal() {
    return getCart().reduce((sum, l) => {
      const p = productById(l.id);
      return sum + (p ? p.price * l.qty : 0);
    }, 0);
  }
  function shippingFor(methodId, subtotal) {
    const s = getSettings().shipping;
    const fee = Number(s[methodId] || 0);
    if (methodId === "local" && subtotal >= Number(s.freeOver || 0)) return 0;
    return fee;
  }

  /* ------------------------------ orders ------------------------------ */
  function getOrders() {
    const list = read(KEYS.orders, []);
    return Array.isArray(list) ? list : [];
  }
  function addOrder(order) {
    const list = getOrders();
    list.unshift(order);
    write(KEYS.orders, list);
    return order;
  }
  function updateOrder(id, patch) {
    const list = getOrders().map((o) => (o.id === id ? Object.assign({}, o, patch) : o));
    write(KEYS.orders, list);
    return list;
  }
  function orderNumber() {
    const stamp = Date.now().toString(36).toUpperCase().slice(-5);
    const rand = Math.random().toString(36).toUpperCase().slice(2, 4);
    return "TLB-" + stamp + rand;
  }

  /* -------------------------- customer account ------------------------ */
  function getUser() {
    return read(KEYS.user, null);
  }
  function setUser(user) {
    write(KEYS.user, user);
    return user;
  }
  function clearUser() {
    try { localStorage.removeItem(KEYS.user); } catch (e) {}
    delete memory[KEYS.user];
    document.dispatchEvent(new CustomEvent("tlb:change", { detail: { key: KEYS.user } }));
  }

  /* ---------------------------- messages ------------------------------ */
  function getMessages() {
    const list = read(KEYS.messages, []);
    return Array.isArray(list) ? list : [];
  }
  function addMessage(message) {
    const list = getMessages();
    list.unshift(message);
    write(KEYS.messages, list);
    return message;
  }

  /* ------------------------------ toast ------------------------------- */
  let toastWrap = null;
  function toast(message) {
    if (!toastWrap) {
      toastWrap = document.createElement("div");
      toastWrap.className = "toast-wrap";
      toastWrap.setAttribute("role", "status");
      toastWrap.setAttribute("aria-live", "polite");
      document.body.appendChild(toastWrap);
    }
    const el = document.createElement("div");
    el.className = "toast";
    el.innerHTML = icon("check") + "<span>" + escapeHTML(message) + "</span>";
    toastWrap.appendChild(el);
    setTimeout(() => {
      el.classList.add("is-out");
      setTimeout(() => el.remove(), 320);
    }, 3200);
  }

  /* --------------------------- body lock ------------------------------ */
  let lockCount = 0;
  function lockScroll(on) {
    lockCount = Math.max(0, lockCount + (on ? 1 : -1));
    document.body.classList.toggle("is-locked", lockCount > 0);
  }

  window.TLB = {
    KEYS: KEYS,
    read: read,
    write: write,
    money: money,
    escape: escapeHTML,
    dateLabel: dateLabel,
    categoryName: categoryName,
    icon: icon,
    getProducts: getProducts,
    saveProducts: saveProducts,
    productById: productById,
    resetProducts: resetProducts,
    getSettings: getSettings,
    saveSettings: saveSettings,
    cart: {
      get: getCart,
      add: addToCart,
      setQty: setLineQty,
      remove: removeLine,
      clear: clearCart,
      count: cartCount,
      subtotal: cartSubtotal,
      shippingFor: shippingFor
    },
    orders: { get: getOrders, add: addOrder, update: updateOrder, nextNumber: orderNumber },
    user: { get: getUser, set: setUser, clear: clearUser },
    messages: { get: getMessages, add: addMessage },
    toast: toast,
    lockScroll: lockScroll
  };
})();
