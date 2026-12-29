/* ==========================================================================
   admin.js — Owner dashboard
   Product CRUD, inline price editing, order statuses, messages, settings.
   All data is persisted in localStorage so the shop owner can manage the
   catalogue without a developer. Swap TLB.saveProducts() for an API call to
   go multi-device (see README.md § Step 5).
   ========================================================================== */

(function () {
  "use strict";

  const T = window.TLB;
  const state = { tab: "products", search: "", editingId: null };

  document.addEventListener("DOMContentLoaded", init);

  function init() {
    bindLogin();
    bindTabs();
    bindDrawer();
    bindProductForm();
    bindOrders();
    bindSettings();
    bindMisc();

    const session = T.read(T.KEYS.admin, null);
    if (session && session.username) unlock(false);
  }

  /* ------------------------------ auth -------------------------------- */
  function bindLogin() {
    const form = document.querySelector("[data-login-form]");
    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = form.querySelector("[data-login-status]");
      const username = form.username.value.trim();
      const password = form.password.value;
      const creds = T.getSettings().admin;
      if (username.toLowerCase() === String(creds.username).toLowerCase() && password === creds.password) {
        T.write(T.KEYS.admin, { username: username, at: Date.now() });
        unlock(true);
      } else {
        status.className = "form-status is-error";
        status.textContent = "That username and password do not match. Try admin / boutique2026.";
      }
    });
  }

  function unlock(greet) {
    document.getElementById("adminGate").hidden = true;
    document.getElementById("adminApp").hidden = false;
    renderAll();
    if (greet) T.toast("Welcome back — you are signed in.");
  }

  /* ------------------------------ tabs -------------------------------- */
  function bindTabs() {
    document.querySelectorAll("[data-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        state.tab = btn.dataset.tab;
        document.querySelectorAll("[data-tab]").forEach((b) => b.classList.toggle("is-active", b === btn));
        document.querySelectorAll("[data-panel]").forEach((panel) => {
          panel.hidden = panel.dataset.panel !== state.tab;
        });
      });
    });
  }

  function renderAll() {
    renderStats();
    renderProducts();
    renderOrders();
    renderMessages();
    fillSettings();
  }

  /* ------------------------------ stats ------------------------------- */
  function renderStats() {
    const products = T.getProducts();
    const orders = T.orders.get();
    const revenue = orders.reduce((sum, o) => sum + (Number(o.total) || 0), 0);
    const fresh = orders.filter((o) => o.status === "New").length;
    setText("[data-stat-products]", products.length);
    setText("[data-stat-orders]", orders.length);
    setText("[data-stat-revenue]", T.money(revenue));
    setText("[data-stat-new]", fresh);
  }

  function setText(selector, value) {
    document.querySelectorAll(selector).forEach((el) => (el.textContent = value));
  }

  /* ---------------------------- products ------------------------------ */
  function renderProducts() {
    const tbody = document.querySelector("[data-products-table] tbody");
    let products = T.getProducts();
    if (state.search) {
      const q = state.search.toLowerCase();
      products = products.filter((p) => (p.title + " " + p.category).toLowerCase().includes(q));
    }

    if (!products.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="admin-empty">No products yet. Use “Add product” to create your first one.</td></tr>`;
      return;
    }

    tbody.innerHTML = products
      .map(
        (p) => `
      <tr>
        <td>
          <div style="display:flex;gap:12px;align-items:center">
            <img src="${T.escape(p.image)}" alt="" width="46" height="56">
            <div>
              <div class="p-name">${T.escape(p.title)}</div>
              <div class="p-cat">${T.escape(T.categoryName(p.category))}</div>
            </div>
          </div>
        </td>
        <td style="text-transform:capitalize">${T.escape(p.category)}</td>
        <td><input class="price-input" type="number" step="0.01" min="0" value="${Number(p.price).toFixed(2)}" data-price-id="${T.escape(p.id)}" aria-label="Price for ${T.escape(p.title)}"></td>
        <td>${p.compareAt ? T.money(p.compareAt) : "—"}</td>
        <td>${p.stock}</td>
        <td>
          ${p.featured ? '<span class="badge badge--muted">Featured</span> ' : ""}
          ${p.isNew ? '<span class="badge badge--new">New</span> ' : ""}
          ${p.stock === 0 ? '<span class="badge badge--sale">Sold out</span>' : ""}
        </td>
        <td>
          <div class="row-actions">
            <button class="mini-btn" type="button" data-edit="${T.escape(p.id)}">Edit</button>
            <button class="mini-btn mini-btn--danger" type="button" data-delete="${T.escape(p.id)}">Delete</button>
          </div>
        </td>
      </tr>`
      )
      .join("");

    tbody.querySelectorAll("[data-price-id]").forEach((input) => {
      input.addEventListener("change", () => {
        const id = input.dataset.priceId;
        const value = Math.max(0, Number(input.value) || 0);
        const list = T.getProducts().map((p) => (p.id === id ? Object.assign({}, p, { price: value }) : p));
        T.saveProducts(list);
        input.value = value.toFixed(2);
        T.toast("Price updated to " + T.money(value));
        renderStats();
      });
    });

    tbody.querySelectorAll("[data-edit]").forEach((btn) => {
      btn.addEventListener("click", () => openEditor(btn.dataset.edit));
    });

    tbody.querySelectorAll("[data-delete]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const product = T.productById(btn.dataset.delete);
        if (!product) return;
        if (!window.confirm(`Delete “${product.title}”? This cannot be undone.`)) return;
        T.saveProducts(T.getProducts().filter((p) => p.id !== btn.dataset.delete));
        renderProducts();
        renderStats();
        T.toast("Product deleted");
      });
    });
  }

  function bindProductForm() {
    const form = document.querySelector("[data-product-form]");
    const preview = document.querySelector("[data-image-preview]");
    const imageField = form.querySelector('[name="image"]');
    const upload = form.querySelector("[data-image-upload]");

    const refreshPreview = () => {
      const src = imageField.value.trim();
      preview.innerHTML = src
        ? `<img src="${T.escape(src)}" alt="" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">`
        : `<div style="border:1px dashed var(--line-strong);border-radius:8px;padding:26px;text-align:center;font-size:.82rem;color:var(--ink-3)">No image selected yet</div>`;
    };
    imageField.addEventListener("input", refreshPreview);

    upload.addEventListener("change", () => {
      const file = upload.files && upload.files[0];
      if (!file) return;
      if (file.size > 2.2 * 1024 * 1024) {
        T.toast("That image is over 2 MB — please pick a smaller file.");
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        imageField.value = reader.result;
        refreshPreview();
        T.toast("Photo ready — remember to save.");
      };
      reader.readAsDataURL(file);
    });

    form.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = form.querySelector("[data-product-status]");
      form.querySelectorAll(".field").forEach((f) => f.classList.remove("has-error"));

      const title = form.title.value.trim();
      const price = Number(form.price.value);
      let bad = false;
      if (!title) { form.title.closest(".field").classList.add("has-error"); bad = true; }
      if (!(price > 0)) { form.price.closest(".field").classList.add("has-error"); bad = true; }
      if (bad) {
        status.className = "form-status is-error";
        status.textContent = "Please add a title and a price above 0.";
        return;
      }

      const compareAtRaw = form.compareAt.value.trim();
      const sizesRaw = form.sizes.value.trim();
      const list = T.getProducts();
      const existing = state.editingId ? list.find((p) => p.id === state.editingId) : null;

      const data = {
        id: existing ? existing.id : "p-" + Date.now().toString(36),
        title: title,
        category: form.category.value,
        price: price,
        compareAt: compareAtRaw ? Number(compareAtRaw) : null,
        image: form.image.value.trim() || "assets/product-shirt.jpg",
        description: form.description.value.trim(),
        sizes: sizesRaw ? sizesRaw.split(",").map((s) => s.trim()).filter(Boolean) : ["One size"],
        stock: Math.max(0, Number(form.stock.value) || 0),
        featured: form.featured.checked,
        isNew: form.isNew.checked,
        createdAt: existing ? existing.createdAt : Date.now()
      };

      const next = existing
        ? list.map((p) => (p.id === existing.id ? data : p))
        : list.concat([data]);
      T.saveProducts(next);
      renderProducts();
      renderStats();
      closeDrawer();
      T.toast(existing ? "Product updated" : "Product added to the store");
    });
  }

  function openEditor(id) {
    const form = document.querySelector("[data-product-form]");
    const title = document.querySelector("[data-drawer-title]");
    const status = form.querySelector("[data-product-status]");
    status.className = "form-status";
    form.reset();

    if (id) {
      const p = T.productById(id);
      if (!p) return;
      state.editingId = id;
      title.textContent = "Edit product";
      form.title.value = p.title;
      form.category.value = p.category;
      form.price.value = Number(p.price).toFixed(2);
      form.compareAt.value = p.compareAt ? Number(p.compareAt).toFixed(2) : "";
      form.sizes.value = (p.sizes || []).join(", ");
      form.description.value = p.description || "";
      form.image.value = p.image || "";
      form.stock.value = p.stock || 0;
      form.featured.checked = !!p.featured;
      form.isNew.checked = !!p.isNew;
    } else {
      state.editingId = null;
      title.textContent = "Add product";
      form.category.value = "women";
      form.stock.value = 10;
      form.sizes.value = "S, M, L, XL";
      form.image.value = "assets/product-shirt.jpg";
    }

    document.querySelector("[data-image-preview]").dispatchEvent(new Event("x"));
    const preview = document.querySelector("[data-image-preview]");
    const src = form.image.value.trim();
    preview.innerHTML = src
      ? `<img src="${T.escape(src)}" alt="" style="width:100%;max-height:180px;object-fit:cover;border-radius:8px;border:1px solid var(--line)">`
      : "";

    const drawer = document.getElementById("productDrawer");
    drawer.classList.add("is-open");
    drawer.setAttribute("aria-hidden", "false");
    setTimeout(() => form.title.focus(), 120);
  }

  function closeDrawer() {
    const drawer = document.getElementById("productDrawer");
    drawer.classList.remove("is-open");
    drawer.setAttribute("aria-hidden", "true");
  }

  function bindDrawer() {
    document.querySelectorAll("[data-close-drawer]").forEach((el) => {
      el.addEventListener("click", closeDrawer);
    });
    document.querySelector("[data-new-product]").addEventListener("click", () => openEditor(null));
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeDrawer();
    });
    const search = document.querySelector("[data-product-search]");
    search.addEventListener("input", () => {
      state.search = search.value.trim();
      renderProducts();
    });
  }

  /* ------------------------------ orders ------------------------------ */
  const STATUSES = ["New", "Confirmed", "Packed", "Shipped", "Delivered", "Cancelled"];

  function renderOrders() {
    const tbody = document.querySelector("[data-orders-table] tbody");
    const orders = T.orders.get();
    if (!orders.length) {
      tbody.innerHTML = `<tr><td colspan="7" class="admin-empty">No orders yet. Place a test order from the storefront to see it here.</td></tr>`;
      return;
    }
    tbody.innerHTML = orders
      .map((o) => {
        const items = (o.items || []).reduce((sum, i) => sum + i.qty, 0);
        return `
        <tr>
          <td>
            <strong style="letter-spacing:.04em">${T.escape(o.id)}</strong>
            <div class="p-cat">${T.dateLabel(o.createdAt)}</div>
          </td>
          <td>
            ${T.escape(o.customer.name)}
            <div class="p-cat">${T.escape(o.customer.phone)}</div>
          </td>
          <td>${items}</td>
          <td><strong>${T.money(o.total)}</strong></td>
          <td>${T.escape(o.payment.label)}${o.payment.last4 ? " ··" + T.escape(o.payment.last4) : ""}</td>
          <td>
            <select data-order-status="${T.escape(o.id)}" style="padding:6px 28px 6px 8px;font-size:.8rem;min-width:120px">
              ${STATUSES.map((s) => `<option value="${s}" ${o.status === s ? "selected" : ""}>${s}</option>`).join("")}
            </select>
          </td>
          <td>
            <div class="row-actions">
              <button class="mini-btn" type="button" data-order-view="${T.escape(o.id)}">Details</button>
            </div>
          </td>
        </tr>`;
      })
      .join("");

    tbody.querySelectorAll("[data-order-status]").forEach((select) => {
      select.addEventListener("change", () => {
        T.orders.update(select.dataset.orderStatus, { status: select.value });
        renderStats();
        T.toast("Order marked as " + select.value);
      });
    });

    tbody.querySelectorAll("[data-order-view]").forEach((btn) => {
      btn.addEventListener("click", () => showOrder(btn.dataset.orderView));
    });
  }

  function showOrder(id) {
    const order = T.orders.get().find((o) => o.id === id);
    if (!order) return;
    const lines = (order.items || [])
      .map(
        (i) =>
          `<div style="display:flex;justify-content:space-between;gap:12px;padding:6px 0;border-bottom:1px dashed var(--line)">
             <span>${i.qty} × ${T.escape(i.title)} <small style="color:var(--ink-3)">(${T.escape(i.size)})</small></span>
             <span>${T.money(i.price * i.qty)}</span>
           </div>`
      )
      .join("");

    const panel = document.querySelector("#productDrawer");
    document.querySelector("[data-drawer-title]").textContent = "Order " + order.id;
    document.querySelector("[data-product-form]").hidden = true;
    let detail = panel.querySelector("[data-order-detail]");
    if (!detail) {
      detail = document.createElement("div");
      detail.setAttribute("data-order-detail", "");
      panel.querySelector(".admin-drawer__panel").appendChild(detail);
    }
    detail.innerHTML = `
      <p style="font-size:.86rem;color:var(--ink-3);margin-bottom:16px">
        Placed ${T.dateLabel(order.createdAt)} · ${T.escape(order.status)} · ${T.escape(order.payment.label)}
      </p>
      <h3 style="font-family:var(--font-body);font-size:.95rem;margin-bottom:8px">Customer</h3>
      <p style="font-size:.9rem;margin-bottom:16px">
        ${T.escape(order.customer.name)}<br>
        ${T.escape(order.customer.phone)}${order.customer.email ? "<br>" + T.escape(order.customer.email) : ""}<br>
        ${T.escape(order.address.address)}, ${T.escape(order.address.city)} ${T.escape(order.address.zip)}
      </p>
      ${order.notes ? `<h3 style="font-family:var(--font-body);font-size:.95rem;margin-bottom:8px">Notes</h3><p style="font-size:.88rem;color:var(--ink-3);margin-bottom:16px">${T.escape(order.notes)}</p>` : ""}
      <h3 style="font-family:var(--font-body);font-size:.95rem;margin-bottom:8px">Items</h3>
      ${lines}
      <div style="display:flex;justify-content:space-between;padding:8px 0;font-size:.9rem"><span>Subtotal</span><span>${T.money(order.subtotal)}</span></div>
      <div style="display:flex;justify-content:space-between;padding:4px 0;font-size:.9rem"><span>Delivery</span><span>${order.shipping === 0 ? "Free" : T.money(order.shipping)}</span></div>
      <div style="display:flex;justify-content:space-between;padding:10px 0;font-weight:700;border-top:1px solid var(--line);margin-top:6px"><span>Total</span><span>${T.money(order.total)}</span></div>
      <p style="font-size:.78rem;color:var(--ink-3);margin-top:14px">Payment reference: ${T.escape(order.payment.reference)}</p>
      <div style="display:flex;gap:8px;margin-top:18px;flex-wrap:wrap">
        <a class="mini-btn" href="tel:${T.escape(order.customer.phone).replace(/[^\d+]/g, "")}">Call customer</a>
        <a class="mini-btn" href="https://wa.me/${T.escape(order.customer.phone).replace(/\D/g, "")}" target="_blank" rel="noopener">WhatsApp</a>
        <button class="mini-btn" type="button" data-print-order>Print</button>
      </div>`;
    detail.querySelector("[data-print-order]").addEventListener("click", () => window.print());

    panel.classList.add("is-open");
    panel.setAttribute("aria-hidden", "false");
  }

  function bindOrders() {
    const exportBtn = document.querySelector("[data-export-orders]");
    exportBtn.addEventListener("click", () => {
      const orders = T.orders.get();
      if (!orders.length) {
        T.toast("There are no orders to export yet.");
        return;
      }
      const rows = [["Order", "Date", "Customer", "Phone", "Email", "City", "Items", "Subtotal", "Delivery", "Total", "Payment", "Status"]];
      orders.forEach((o) => {
        rows.push([
          o.id,
          new Date(o.createdAt).toISOString().slice(0, 10),
          o.customer.name,
          o.customer.phone,
          o.customer.email || "",
          o.address.city || "",
          (o.items || []).map((i) => `${i.qty}x ${i.title} (${i.size})`).join(" | "),
          o.subtotal.toFixed(2),
          o.shipping.toFixed(2),
          o.total.toFixed(2),
          o.payment.label,
          o.status
        ]);
      });
      const csv = rows.map((r) => r.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(",")).join("\n");
      const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
      const link = document.createElement("a");
      link.href = URL.createObjectURL(blob);
      link.download = "local-boutique-orders-" + new Date().toISOString().slice(0, 10) + ".csv";
      link.click();
      URL.revokeObjectURL(link.href);
      T.toast("Orders exported as CSV");
    });
  }

  /* ----------------------------- messages ----------------------------- */
  function renderMessages() {
    const tbody = document.querySelector("[data-messages-table] tbody");
    const messages = T.messages.get();
    if (!messages.length) {
      tbody.innerHTML = `<tr><td colspan="5" class="admin-empty">No enquiries yet. Messages sent from the contact form land here.</td></tr>`;
      return;
    }
    tbody.innerHTML = messages
      .map(
        (m) => `
      <tr>
        <td>${T.dateLabel(m.createdAt)}</td>
        <td class="p-name">${T.escape(m.name)}</td>
        <td>
          ${T.escape(m.phone)}
          ${m.email ? `<div class="p-cat">${T.escape(m.email)}</div>` : ""}
        </td>
        <td style="max-width:360px">${T.escape(m.message)}</td>
        <td>
          <div class="row-actions">
            <a class="mini-btn" href="mailto:${T.escape(m.email || "")}?subject=Re: your enquiry to The Local Boutique">Reply</a>
          </div>
        </td>
      </tr>`
      )
      .join("");
  }

  /* ----------------------------- settings ----------------------------- */
  function fillSettings() {
    const settings = T.getSettings();
    const form = document.querySelector("[data-shipping-form]");
    form.local.value = settings.shipping.local;
    form.nationwide.value = settings.shipping.nationwide;
    form.express.value = settings.shipping.express;
    form.freeOver.value = settings.shipping.freeOver;

    const creds = document.querySelector("[data-credentials-form]");
    creds.username.value = settings.admin.username;
    creds.password.value = settings.admin.password;
  }

  function bindSettings() {
    const shipping = document.querySelector("[data-shipping-form]");
    shipping.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = shipping.querySelector("[data-shipping-status]");
      T.saveSettings({
        shipping: {
          local: Number(shipping.local.value) || 0,
          nationwide: Number(shipping.nationwide.value) || 0,
          express: Number(shipping.express.value) || 0,
          freeOver: Number(shipping.freeOver.value) || 0
        }
      });
      status.className = "form-status is-success";
      status.textContent = "Delivery rules saved — checkout now uses these rates.";
      T.toast("Delivery rules updated");
    });

    const creds = document.querySelector("[data-credentials-form]");
    creds.addEventListener("submit", (e) => {
      e.preventDefault();
      const status = creds.querySelector("[data-credentials-status]");
      const username = creds.username.value.trim();
      const password = creds.password.value;
      if (username.length < 3 || password.length < 6) {
        status.className = "form-status is-error";
        status.textContent = "Use a username of 3+ characters and a password of 6+ characters.";
        return;
      }
      T.saveSettings({ admin: { username: username, password: password } });
      status.className = "form-status is-success";
      status.textContent = "Dashboard credentials updated.";
      T.toast("Credentials updated");
    });

    document.querySelector("[data-reset-demo]").addEventListener("click", () => {
      if (!window.confirm("Restore the demo catalogue and delete all test orders and messages?")) return;
      T.resetProducts();
      T.orders.get().forEach((o) => T.orders.update(o.id, {}));
      T.write(T.KEYS.orders, []);
      T.write(T.KEYS.messages, []);
      renderAll();
      T.toast("Demo data restored");
    });

    document.querySelector("[data-logout]").addEventListener("click", () => {
      T.write(T.KEYS.admin, null);
      document.getElementById("adminApp").hidden = true;
      document.getElementById("adminGate").hidden = false;
      T.toast("Signed out");
    });
  }

  /* ------------------------------- misc ------------------------------- */
  function bindMisc() {
    document.addEventListener("tlb:change", (e) => {
      if (document.getElementById("adminApp").hidden) return;
      if (e.detail.key === T.KEYS.products) {
        renderProducts();
        renderStats();
      }
    });
    window.addEventListener("storage", () => {
      if (document.getElementById("adminApp").hidden) return;
      renderAll();
    });
  }
})();
