/* ==========================================================================
   data.js — Single source of truth for store content & seed catalogue.
   Everything here can be overridden by the shop owner from /admin.html
   (saved to the browser's localStorage) — see README.md § Content updates.

   For a production launch, replace SEED_PRODUCTS + DEFAULT_SETTINGS with a
   fetch() to your backend/CMS and keep the same object shape.
   ========================================================================== */

const SITE = {
  name: "The Local Boutique",
  tagline: "Clothes & Fashion Accessories",
  established: 2026,
  domain: "thelocalboutique.com",
  email: "info@thelocalboutique.com",
  phone: "+1 (601) 555-0142",
  phoneHref: "+16015550142",
  whatsapp: "16015550142",
  address: {
    line1: "412 Capitol Street, Suite B",
    city: "Jackson",
    state: "MS",
    zip: "39201",
    country: "USA",
    full: "412 Capitol Street, Suite B, Jackson, MS 39201, USA"
  },
  hours: "Daily, 10:00 AM – 9:00 PM",
  mapsQuery: "412 Capitol Street, Jackson, MS 39201",
  social: {
    facebook: "https://facebook.com/thelocalboutique",
    instagram: "https://instagram.com/thelocalboutique",
    whatsapp: "https://wa.me/16015550142"
  }
};

const CATEGORIES = [
  {
    id: "women",
    name: "Women's Wear",
    blurb: "Kurtis, tops, dresses and easy western wear.",
    image: "assets/cat-women.jpg"
  },
  {
    id: "men",
    name: "Men's Collection",
    blurb: "Shirts, t-shirts, polos and casual staples.",
    image: "assets/cat-men.jpg"
  },
  {
    id: "accessories",
    name: "Fashion Accessories",
    blurb: "Bags, belts, sunglasses, wallets and jewellery.",
    image: "assets/cat-accessories.jpg"
  }
];

/* Default shipping / delivery rules.
   Used by the cart and editable from the admin dashboard. */
const DEFAULT_SETTINGS = {
  shipping: {
    local: 4.99,
    nationwide: 7.99,
    express: 14.99,
    freeOver: 50
  },
  admin: {
    // Front-end demo gate only. Real deployments must authenticate on a server.
    username: "admin",
    password: "boutique2026"
  }
};

/* Delivery methods offered at checkout */
const DELIVERY_METHODS = [
  {
    id: "local",
    label: "Local delivery",
    note: "Jackson area · 1–2 days · Cash on Delivery available",
    key: "local"
  },
  {
    id: "nationwide",
    label: "Nationwide shipping",
    note: "3–5 business days",
    key: "nationwide"
  },
  {
    id: "express",
    label: "Express shipping",
    note: "1–2 business days",
    key: "express"
  }
];

const SEED_PRODUCTS = [
  {
    id: "p-1001",
    title: "Premium Cotton Casual Shirt",
    category: "men",
    price: 18.0,
    compareAt: 22.0,
    image: "assets/product-shirt.jpg",
    description:
      "Breathable 100% combed cotton with a soft hand-feel and a relaxed regular fit. Finished with a curved hem and natural corozo buttons — an everyday shirt that works as well with chinos as it does with denim.",
    sizes: ["S", "M", "L", "XL"],
    stock: 24,
    featured: true,
    isNew: false,
    createdAt: 1764547200000
  },
  {
    id: "p-1002",
    title: "Ethnic Designer Kurti",
    category: "women",
    price: 25.0,
    compareAt: null,
    image: "assets/product-kurti.jpg",
    description:
      "Hand-block inspired embroidery on a lightweight rayon base, cut in a flattering Anarkali silhouette with a matching dupatta. Easy to dress up for an occasion or down for a workday.",
    sizes: ["S", "M", "L", "XL"],
    stock: 18,
    featured: true,
    isNew: true,
    createdAt: 1766880000000
  },
  {
    id: "p-1003",
    title: "Classic Leather Handbag",
    category: "accessories",
    price: 32.0,
    compareAt: 40.0,
    image: "assets/product-handbag.jpg",
    description:
      "Structured vegan leather shoulder bag with a soft-touch lining, magnetic top closure and an adjustable strap. Roomy enough for a tablet, slim enough for evenings out.",
    sizes: ["One size"],
    stock: 12,
    featured: true,
    isNew: false,
    createdAt: 1763856000000
  },
  {
    id: "p-1004",
    title: "Trendy Sunglasses & Fashion Watch",
    category: "accessories",
    price: 12.0,
    compareAt: null,
    image: "assets/product-sunglasses.jpg",
    description:
      "A ready-to-gift duo: UV400 round sunglasses with a light metal frame, paired with a slim quartz watch on a stitched strap. Sold as a set.",
    sizes: ["One size"],
    stock: 31,
    featured: true,
    isNew: true,
    createdAt: 1767139200000
  },
  {
    id: "p-1005",
    title: "Floral Summer Maxi Dress",
    category: "women",
    price: 28.0,
    compareAt: null,
    image: "assets/product-dress.jpg",
    description:
      "Airy halter-neck maxi in a soft floral print with a smocked waist and full skirt. Fully lined bodice; ideal for warm afternoons and holiday evenings.",
    sizes: ["XS", "S", "M", "L"],
    stock: 15,
    featured: false,
    isNew: true,
    createdAt: 1766534400000
  },
  {
    id: "p-1006",
    title: "Gold Plated Hoop Earrings",
    category: "accessories",
    price: 9.5,
    compareAt: 14.0,
    image: "assets/product-earrings.jpg",
    description:
      "Tarnish-resistant 18k gold plated hoops with a secure post closure. Lightweight enough for all-day wear and a lovely everyday accent.",
    sizes: ["One size"],
    stock: 40,
    featured: false,
    isNew: false,
    createdAt: 1762992000000
  },
  {
    id: "p-1007",
    title: "Classic Navy Polo Shirt",
    category: "men",
    price: 15.0,
    compareAt: 19.0,
    image: "assets/product-polo.jpg",
    description:
      "Pique-knit cotton polo with a ribbed collar, two-button placket and a clean, slightly tapered body. Holds its shape wash after wash — an easy upgrade on a plain tee.",
    sizes: ["S", "M", "L", "XL", "XXL"],
    stock: 22,
    featured: false,
    isNew: true,
    createdAt: 1767225600000
  },
  {
    id: "p-1008",
    title: "Linen Blend Co-ord Set",
    category: "women",
    price: 34.0,
    compareAt: null,
    image: "assets/product-coord.jpg",
    description:
      "Boxy short-sleeve shirt with matching wide-leg trousers in a breathable linen-cotton blend. Wear it together for an effortless set, or split it with pieces you already own.",
    sizes: ["XS", "S", "M", "L", "XL"],
    stock: 14,
    featured: false,
    isNew: false,
    createdAt: 1766620800000
  }
];


const TESTIMONIALS = [
  {
    quote:
      "I’ve been shopping at their local store for years. Being able to browse and order online makes it so much easier!",
    name: "Sarah M.",
    meta: "Regular customer · Jackson"
  },
  {
    quote:
      "Great fabric quality and the delivery was right on time. Highly recommend!",
    name: "David K.",
    meta: "Verified order · Fondren"
  }
];

const VALUE_PROPS = [
  {
    icon: "pin",
    title: "Local & Trusted",
    text: "Your neighbourhood favourite shop, now with easy online ordering and real people behind it."
  },
  {
    icon: "sparkle",
    title: "Premium Quality",
    text: "Handpicked fabrics and trendy designs with zero compromise on quality."
  },
  {
    icon: "truck",
    title: "Fast & Reliable Delivery",
    text: "Convenient doorstep delivery with Cash on Delivery available across the city."
  },
  {
    icon: "refresh",
    title: "Easy Exchange",
    text: "Hassle-free 7-day exchange policy if you need a different size or style."
  }
];

const FAQS = [
  {
    q: "How do I place an order?",
    a: "Browse the collection, add items to your cart and head to checkout. Enter your delivery details, pick a payment method and confirm — you will get an order number instantly. You can also call or WhatsApp us and we will place the order for you."
  },
  {
    q: "Do you offer Cash on Delivery?",
    a: "Yes. Cash on Delivery is available for local orders in and around Jackson. Nationwide and express orders can be paid by card or mobile banking."
  },
  {
    q: "What is your exchange policy?",
    a: "Unused items with tags attached can be exchanged within 7 days of delivery. Bring the item to the shop or message us and we will arrange a pickup. Sale items are exchange-only."
  },
  {
    q: "How long does delivery take?",
    a: "Local delivery arrives in 1–2 days, nationwide shipping in 3–5 business days, and express shipping in 1–2 business days."
  },
  {
    q: "Can I see a product before buying?",
    a: "Of course. Everything on the site is stocked in the shop at 412 Capitol Street, Suite B. Drop by any day between 10:00 AM and 9:00 PM."
  }
];
