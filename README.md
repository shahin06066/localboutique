# The Local Boutique — Website

A fast, responsive two-page e-commerce website for **The Local Boutique**
(clothes & fashion accessories, Jackson, MS), built to the content brief you
approved: a Home/Shop page, an About & Contact page, working cart and checkout,
an owner dashboard for adding products and changing prices, and payment
integration points.

Hand-coded HTML, CSS and vanilla JavaScript — no frameworks, no build step, no
licence fees. Total page weight is under 1 MB, so it loads quickly on mobile
data.

---

## 1. What's included

| Page | File | Contents |
| --- | --- | --- |
| Home / Shop | `index.html` | Header + navigation, search, cart, account, hero banner, trust strip, 3 categories, featured products & new arrivals, full shop grid with category filters and sorting, "Why shop with us", testimonials, "visit the shop" banner, footer |
| About & Contact | `about.html` | Our Story with store photo, store details (address, phone, e-mail, hours), contact/order-enquiry form, store location map, payment & delivery information, FAQ / return policy, footer |
| Owner dashboard | `admin.html` | Secure-ish login, catalogue table with **inline price editing**, add/edit/delete products (incl. photo upload), order list with fulfilment statuses, customer enquiries, delivery-charge settings, CSV export |

**Storefront features**
- Product quick view with size selector and quantity
- Slide-out cart with quantity controls and free-delivery progress
- 3-step checkout: details → delivery method → payment
- Card / Mobile banking / Cash on Delivery payment paths
- Card number formatting + Luhn/expiry validation (see §6 before going live)
- Order confirmation with order number, and an account area with order history
- Live product search (header field), category filters, 5 sort options
- Fully responsive (desktop / tablet / mobile), keyboard accessible, reduced-motion friendly

**Files**

```
the-local-boutique/
├── index.html            Home + Shop
├── about.html            About Us + Contact
├── admin.html            Owner dashboard (noindex)
├── robots.txt            SEO
├── sitemap.xml           SEO
├── css/
│   └── style.css         All styling (design tokens at the top)
├── js/
│   ├── data.js           Store details, categories, seed products, FAQs
│   ├── core.js           Shared state: storage, cart, orders, formatting
│   ├── payments.js       Payment gateway layer (demo mode + live hookup notes)
│   ├── app.js            Storefront behaviour
│   └── admin.js          Dashboard behaviour
└── assets/               Logo, hero, product and store photos (optimised)
```

---

## 2. Run it locally

Any static server works:

```bash
cd the-local-boutique
python3 -m http.server 8080
# then open http://localhost:8080
```

(Opening `index.html` directly by double-click also works, but a local server is
closer to the real hosting environment.)

---

## 3. Updating the site yourself (owner guide)

Go to **`/admin.html`** (also linked in the footer as "Owner login").

- Username: `admin`
- Password: `boutique2026` ← change this in **Settings → Dashboard access**

From the dashboard you can:

1. **Add a product** — “+ Add product”. Title, category, price, optional
   compare-at price (shows a “Save %” badge), sizes, description, stock, and a
   photo (pick a file from `assets/` or upload a new one).
2. **Change a price** — type in the price box in the catalogue table and press
   Tab/Enter. It saves instantly and the storefront updates.
3. **Feature a product** — tick “Featured” in the editor; it appears in
   “This week’s picks”. Tick “New arrival” for the green **New** badge.
4. **Delete a product** — “Delete” on the row (asks for confirmation).
5. **Manage orders** — every checkout lands in **Orders**. Set the status
   (New → Confirmed → Packed → Shipped → Delivered), open **Details** to see the
   customer, address and items, then **call/WhatsApp** the customer from there.
6. **Read enquiries** — messages from the contact form appear under **Messages**.
7. **Change delivery charges** — **Settings → Delivery charges**
   (local / nationwide / express, and the free-delivery threshold).

> **Where is the data stored?**
> In this static version everything is saved in the browser's `localStorage`
> (products, orders, enquiries, settings). That means it is per-device: your
> edits appear on your browser/phone, not on a shared server yet. This makes the
> site 100% testable now with zero hosting cost. **Before launch, connect a small
> backend** so products and orders are shared across devices — see §5.

Content that lives in the code (store address, phone, opening hours, category
images, FAQs, testimonials) is in **`js/data.js`** — one file, clearly labelled,
easy to edit without touching layout.

---

## 4. Design system (for future edits)

Everything is driven by CSS custom properties at the top of `css/style.css`:

```css
--cream: #f8f5ed;      /* page background (matches the logo files) */
--ink: #1e2a38;        /* navy — text, buttons, footer */
--terracotta: #c4703f; /* accent — CTAs, links, sale badges */
--gold: #dda45e;       /* secondary accent */
--font-display: ...    /* serif for headings */
--font-body: ...       /* system sans for UI text */
```

Change a value there and the whole site follows. Typography uses system fonts
(no Google Fonts request), which keeps the site fast and privacy-friendly.

---

## 5. Going live with real data (recommended next step)

The shop needs products and orders to be shared, not stored per-browser. The
cheapest reliable route (fits the current budget) is to deploy on Vercel and add
two small serverless functions plus a hosted database:

**Option A — Vercel + Supabase (recommended, free tiers)**
1. Create a Supabase project; two tables: `products` (same fields as in
   `js/data.js`) and `orders`.
2. Deploy the site to Vercel (§7).
3. Add `/api/products.js` and `/api/orders.js` serverless functions that read and
   write Supabase using the service key stored as a Vercel environment variable.
4. In `js/core.js`, replace the bodies of `getProducts()` / `saveCart()` /
   `addOrder()` with `fetch()` calls to those endpoints — the rest of the app
   (rendering, admin, checkout) needs no changes because the object shapes stay
   the same.
5. Add Supabase Auth (e-mail magic link) for the owner dashboard and delete the
   demo password gate in `admin.html`.
6. Point the contact form at Resend/Postmark (or a Google Sheet webhook) so
   enquiries arrive by e-mail.

**Option B — Shopify "lite" / Snipcart** if you'd rather not maintain a
database; products then live in the e-commerce platform and this design is used
as the theme.

**Option C — stay static** (fine for launch week): products are edited in
`admin.html` and exported, then committed to `js/data.js`.

---

## 6. Payments — how to switch from demo to live

Checkout is fully wired; only the authorisation step is simulated. All payment
code is isolated in **`js/payments.js`** (`PaymentGateway.pay()`).

**Demo mode (current)** — no money moves. Test cards:

| Card number | Result |
| --- | --- |
| `4242 4242 4242 4242` | Approved |
| `5555 5555 5555 4444` | Approved (Mastercard) |
| `4000 0000 0000 0002` | Declined (tests the error path) |

Any future expiry and any 3-digit CVC work.

**Going live (Stripe is the simplest for USD + cards):**
1. Create a Stripe account, verify the business, get the **publishable** and
   **secret** keys.
2. Add a Vercel serverless function `/api/checkout.js` that creates a
   PaymentIntent (secret key kept in a Vercel environment variable — never in
   this repo) and returns `client_secret`.
3. In `js/payments.js`, replace the `chargeCard` branch with a `fetch` to that
   endpoint followed by `stripe.confirmCardPayment(client_secret, {...})`.
4. Cash on Delivery already works with no gateway — keep it for local orders.
5. Mobile banking (bKash/Nagad/Rocket) or a local gateway such as SSLCommerz can
   be added the same way: one more `pay()` branch that redirects to the gateway
   and handles the callback.
6. Always keep the "paid" status set by the server (webhook), never by the
   browser.

**PCI note:** with Stripe Elements / Checkout, card details never touch this
server, which keeps you in the simplest PCI (SAQ-A) scope.

---

## 7. Deploying

**Vercel (fastest)**
1. Log in to Vercel → **Add New → Project → Deploy** and drag the
   `the-local-boutique` folder in (or push it to GitHub and import the repo).
2. Framework preset: **Other**. No build command, output directory: `.` (root).
3. You get a free `*.vercel.app` URL immediately; every future push redeploys.
4. **Domain:** Project → Settings → Domains → add `thelocalboutique.com`. Then at
   your registrar point the nameservers to Vercel (or add the A/CNAME records
   Vercel shows). HTTPS is automatic.

The buyer asked for domain + source code from me — the repository folder above is
the complete source, and the domain can be registered in the shop's own name so
they keep ownership.

**Any other host works too** (Netlify, Cloudflare Pages, cPanel/FTP) because
there is no build step — just upload the folder.

---

## 8. SEO & performance — what's done

- Unique `<title>` and meta description per page; canonical URLs; Open Graph +
  Twitter cards for link sharing
- `ClothingStore` structured data (name, address, phone, hours, payment methods)
  on the home page — this is what powers Google's local business panel
- Semantic landmarks (`header/nav/main/section/footer`), one `<h1>` per page,
  descriptive `alt` text on every image, visible focus states
- `sitemap.xml` + `robots.txt` (dashboard excluded from indexing)
- Optimised, correctly sized images, `loading="lazy"` + `decoding="async"` below
  the fold, preloaded hero, no external fonts, no libraries
- Mobile-first responsive layout (tested at 390 px, 768 px, 1440 px)

**To do after launch (30 min of work, high impact):** submit the sitemap in
Google Search Console, create/claim a **Google Business Profile** with the same
NAP details as the site, add GA4 or Plausible analytics, and connect the
Facebook/Instagram links to the real profiles.

---

## 9. Accessibility & browser support

- Keyboard operable throughout (skip link, focus rings, Esc closes overlays)
- Form labels, error messaging and `aria-live` status toasts
- Colour contrast checked against the cream/navy palette
- `prefers-reduced-motion` respected
- Works in current Chrome, Safari, Firefox, Edge (and iOS/Android browsers)

---

## 10. Support

30 days of free support after handover, as agreed. During that window I'll fix
any bug, help with content swaps, and walk you (or your tech contact) through the
deployment and Stripe setup. Suggested placeholders before launch: replace the
sample product photos and the two testimonials with real ones, and swap the demo
dashboard password.
