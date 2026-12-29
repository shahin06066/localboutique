/* ==========================================================================
   payments.js — Payment gateway layer (DEMO / TEST MODE)
   --------------------------------------------------------------------------
   The storefront is a static site, so real charges must be created by a small
   serverless function (Vercel) that holds the secret key. This file keeps the
   checkout UI completely gateway-agnostic:

      PaymentGateway.pay({ method, amount, order, details })
        -> Promise<{ ok, reference, brand, last4, message }>

   DEMO MODE (current): validates the card locally (Luhn + expiry + CVC) and
   returns a mock authorisation so the full order flow can be tested end-to-end.
   Test cards:
      4242 4242 4242 4242  -> approved
      4000 0000 0000 0002  -> declined
      5555 5555 5555 4444  -> approved (Mastercard)

   GOING LIVE (see README.md step 4):
     Replace the body of `chargeCard` / `chargeMobile` with a fetch to your
     endpoint, e.g.
       const res = await fetch('/api/checkout', {
         method: 'POST',
         headers: { 'Content-Type': 'application/json' },
         body: JSON.stringify({ amount, currency: 'usd', items, customer })
       });
       return await res.json();   // { ok, reference, ... }
   Never put a live secret key in this file.
   ========================================================================== */

(function () {
  "use strict";

  const DEMO_MODE = true;

  const METHODS = {
    card: { id: "card", label: "Credit / Debit Card", note: "Visa, Mastercard, Amex · secured by 3-D Secure" },
    mobile: { id: "mobile", label: "Mobile Banking", note: "bKash · Nagad · Rocket — pay from your phone" },
    cod: { id: "cod", label: "Cash on Delivery", note: "Pay the rider when your order arrives (local orders)" }
  };

  /* --------------------------- validators ---------------------------- */
  function luhn(number) {
    const digits = String(number).replace(/\D/g, "");
    if (digits.length < 13 || digits.length > 19) return false;
    let sum = 0;
    let double = false;
    for (let i = digits.length - 1; i >= 0; i--) {
      let d = Number(digits[i]);
      if (double) {
        d *= 2;
        if (d > 9) d -= 9;
      }
      sum += d;
      double = !double;
    }
    return sum % 10 === 0;
  }

  function cardBrand(number) {
    const n = String(number).replace(/\D/g, "");
    if (/^4/.test(n)) return "Visa";
    if (/^5[1-5]/.test(n) || /^2[2-7]/.test(n)) return "Mastercard";
    if (/^3[47]/.test(n)) return "Amex";
    if (/^6(?:011|5)/.test(n)) return "Discover";
    return "Card";
  }

  function formatCardNumber(value) {
    const digits = String(value).replace(/\D/g, "").slice(0, 19);
    return digits.replace(/(.{4})/g, "$1 ").trim();
  }

  function formatExpiry(value) {
    const digits = String(value).replace(/\D/g, "").slice(0, 4);
    if (digits.length <= 2) return digits;
    return digits.slice(0, 2) + " / " + digits.slice(2);
  }

  function validExpiry(value) {
    const digits = String(value).replace(/\D/g, "");
    if (digits.length !== 4) return false;
    const month = Number(digits.slice(0, 2));
    const year = 2000 + Number(digits.slice(2));
    if (month < 1 || month > 12) return false;
    const end = new Date(year, month, 1);
    return end > new Date();
  }

  /* ----------------------------- charge ------------------------------ */
  function reference(prefix) {
    return (
      (prefix || "PAY") +
      "-" +
      Date.now().toString(36).toUpperCase().slice(-6) +
      Math.random().toString(36).toUpperCase().slice(2, 5)
    );
  }

  function chargeCard(details) {
    const number = String(details.number || "").replace(/\D/g, "");
    if (!luhn(number)) {
      return { ok: false, message: "That card number does not look right. Please check and try again." };
    }
    if (!validExpiry(details.expiry)) {
      return { ok: false, message: "Please enter a valid future expiry date (MM / YY)." };
    }
    if (!/^\d{3,4}$/.test(String(details.cvc || ""))) {
      return { ok: false, message: "The security code (CVC) should be 3 or 4 digits." };
    }
    if (number === "4000000000000002") {
      return { ok: false, message: "Your card was declined by the issuer. Please use another card." };
    }
    return {
      ok: true,
      reference: reference("CARD"),
      brand: cardBrand(number),
      last4: number.slice(-4),
      message: "Card authorised."
    };
  }

  function chargeMobile(details) {
    const digits = String(details.mobile || "").replace(/\D/g, "");
    if (digits.length < 10) {
      return { ok: false, message: "Enter the mobile banking number you want to pay from." };
    }
    return {
      ok: true,
      reference: reference("MOB"),
      brand: "Mobile banking",
      last4: digits.slice(-4),
      message: "Payment request sent to your phone."
    };
  }

  function pay(options) {
    const method = (options && options.method) || "cod";
    const details = (options && options.details) || {};

    return new Promise((resolve) => {
      // Simulate gateway round-trip so the UI shows a real "processing" state.
      setTimeout(() => {
        let result;
        if (method === "card") result = chargeCard(details);
        else if (method === "mobile") result = chargeMobile(details);
        else
          result = {
            ok: true,
            reference: reference("COD"),
            brand: "Cash on Delivery",
            last4: "",
            message: "Order confirmed — pay on delivery."
          };
        resolve(Object.assign({ demo: DEMO_MODE, method: method }, result));
      }, 900);
    });
  }

  window.PaymentGateway = {
    demo: DEMO_MODE,
    methods: METHODS,
    pay: pay,
    luhn: luhn,
    cardBrand: cardBrand,
    formatCardNumber: formatCardNumber,
    formatExpiry: formatExpiry,
    validExpiry: validExpiry
  };
})();
