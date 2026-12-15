/* P05 owner prototypes — shared helpers. Vanilla JS, no network, no dependency. PROPOSED, nothing here ships.
   - ?lang=ar switches to Arabic RTL (set before first paint: this file is loaded in <head>).
   - Strings: app keys keep the app's i18n key; strings composed for this prototype use a « c. » key
     and the element gets data-composed (listed in README.md).
   - Formatting mirrors src/utils/format.ts and src/utils/dates.ts (Intl, fr-DZ / ar-DZ). */
(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  var lang = params.get("lang") === "ar" ? "ar" : "fr";
  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";

  var STR = { fr: {}, ar: {} };
  function define(dict) {
    ["fr", "ar"].forEach(function (l) { if (dict[l]) Object.keys(dict[l]).forEach(function (k) { STR[l][k] = dict[l][k]; }); });
  }
  function isComposed(key) { return key.indexOf("c.") === 0; }
  function fill(s, vars) {
    if (!vars) return s;
    return s.replace(/\{\{(\w+)\}\}/g, function (_, k) { return vars[k] != null ? vars[k] : ""; });
  }
  function t(key, vars) {
    var s = STR[lang][key];
    if (s == null) s = STR.fr[key];
    if (s == null) { console.warn("[p05] missing string", key); s = key; }
    s = fill(s, vars);
    /* « pet-sitter » never breaks at its hyphen (U+2011 looks the same). */
    return lang === "fr" ? s.replace(/pet-sitter/g, "pet\u2011sitter") : s;
  }
  var PR = new Intl.PluralRules(lang === "ar" ? "ar" : "fr");
  function pluralKey(key, n) {
    var k = key + "_" + PR.select(n);
    return STR[lang][k] != null ? k : key + "_other";
  }
  function tp(key, n, vars) {
    var v = { count: n };
    if (vars) Object.keys(vars).forEach(function (k) { v[k] = vars[k]; });
    return t(pluralKey(key, n), v);
  }
  /* Bidi isolate for plain-text slots (attributes, titles), as src/utils/format.ts isolate(). */
  function iso(s) { return "⁨" + s + "⁩"; }

  var NF = new Intl.NumberFormat(lang + "-DZ", { style: "currency", currency: "DZD", maximumFractionDigits: 0 });
  function money(n) { return NF.format(n); }
  var DF = new Intl.DateTimeFormat(lang + "-DZ", { day: "numeric", month: "long" });
  var DFY = new Intl.DateTimeFormat(lang + "-DZ", { day: "numeric", month: "long", year: "numeric" });
  function parseISO(s) { var p = String(s).split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function toISO(d) {
    var m = d.getMonth() + 1, day = d.getDate();
    return d.getFullYear() + "-" + (m < 10 ? "0" : "") + m + "-" + (day < 10 ? "0" : "") + day;
  }
  function today() { var d = new Date(); return new Date(d.getFullYear(), d.getMonth(), d.getDate()); }
  function addDays(d, n) { var x = new Date(d.getTime()); x.setDate(x.getDate() + n); return x; }
  function date(isoStr, withYear) { return (withYear ? DFY : DF).format(parseISO(isoStr)); }
  function range(a, b) { return a === b ? date(a) : date(a) + " – " + date(b); }

  /* Translate the static markup. data-t → text, data-t-aria → aria-label, data-t-ph → placeholder, data-t-title → <title>. */
  function apply(scope) {
    var s = scope || document;
    s.querySelectorAll("[data-t]").forEach(function (el) {
      var k = el.getAttribute("data-t");
      el.textContent = t(k);
      if (isComposed(k)) el.setAttribute("data-composed", "");
    });
    s.querySelectorAll("[data-t-aria]").forEach(function (el) {
      var k = el.getAttribute("data-t-aria");
      el.setAttribute("aria-label", t(k));
      if (isComposed(k)) el.setAttribute("data-composed", "aria");
    });
    s.querySelectorAll("[data-t-ph]").forEach(function (el) { el.setAttribute("placeholder", t(el.getAttribute("data-t-ph"))); });
    var title = document.querySelector("title[data-t-title]");
    if (title) document.title = t(title.getAttribute("data-t-title"));
  }
  /* Create an element whose text is a string key (marks composed strings). */
  function el(tag, cls, text, key) {
    var n = document.createElement(tag);
    if (cls) n.className = cls;
    if (text != null) n.textContent = text;
    if (key && isComposed(key)) n.setAttribute("data-composed", "");
    return n;
  }
  /* Keep ?lang=ar on every internal link. */
  function href(url) {
    if (lang !== "ar") return url;
    var hash = "", i = url.indexOf("#");
    if (i >= 0) { hash = url.slice(i); url = url.slice(0, i); }
    return url + (url.indexOf("?") < 0 ? "?" : "&") + "lang=ar" + hash;
  }

  var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';
  function focusables(container) {
    return [].slice.call(container.querySelectorAll(FOCUSABLE)).filter(function (n) {
      return !n.closest("[hidden]") && n.getClientRects().length > 0;
    });
  }
  /* Tab / Shift+Tab cycle inside a container (dialogs, popovers). */
  function trapTab(container, e) {
    if (e.key !== "Tab") return;
    var list = focusables(container);
    if (!list.length) return;
    var first = list[0], last = list[list.length - 1];
    if (e.shiftKey && (document.activeElement === first || !container.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  }
  /* Modal <dialog> with a focus trap, Escape and focus restore to its trigger. */
  function modal(dialog, opts) {
    opts = opts || {};
    var trigger = null;
    dialog.addEventListener("keydown", function (e) { trapTab(dialog, e); });
    dialog.addEventListener("cancel", function (e) { e.preventDefault(); close("cancel"); });
    dialog.addEventListener("click", function (e) { if (e.target === dialog && opts.backdropCloses !== false) close("cancel"); });
    function open(from, focusEl) {
      trigger = from || document.activeElement;
      if (opts.onOpen) opts.onOpen();
      dialog.showModal();
      var target = focusEl || dialog.querySelector("[autofocus]") || focusables(dialog)[0];
      if (target) target.focus();
    }
    function close(reason) {
      if (!dialog.open) return;
      dialog.close();
      if (opts.onClose) opts.onClose(reason);
      if (trigger && trigger.isConnected) trigger.focus();
    }
    return { open: open, close: close };
  }

  var reduceMQ = matchMedia("(prefers-reduced-motion: reduce)");
  function reduced() { return reduceMQ.matches; }

  /* Lucide-grammar icons (2 px stroke at 24, round caps), drawn once per page. */
  var SPRITE = '<svg width="0" height="0" style="position:absolute" aria-hidden="true" focusable="false"><defs>' +
    '<symbol id="i-home" viewBox="0 0 24 24"><path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/></symbol>' +
    '<symbol id="i-requests" viewBox="0 0 24 24"><rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M9 9h6M9 13h6M9 17h3"/></symbol>' +
    '<symbol id="i-messages" viewBox="0 0 24 24"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16a2 2 0 0 1-2-2z"/></symbol>' +
    '<symbol id="i-account" viewBox="0 0 24 24"><circle cx="12" cy="9" r="3.5"/><path d="M5.5 19.5c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5"/></symbol>' +
    '<symbol id="i-chev" viewBox="0 0 24 24"><path d="m7 10 5 5 5-5"/></symbol>' +
    '<symbol id="i-prev" viewBox="0 0 24 24"><path d="m14.5 6-6 6 6 6"/></symbol>' +
    '<symbol id="i-next" viewBox="0 0 24 24"><path d="m9.5 6 6 6-6 6"/></symbol>' +
    '<symbol id="i-back" viewBox="0 0 24 24"><path d="M19 12H5M11 6l-6 6 6 6"/></symbol>' +
    '<symbol id="i-arrow" viewBox="0 0 24 24"><path d="M5 12h14M13 6l6 6-6 6"/></symbol>' +
    '<symbol id="i-pin" viewBox="0 0 24 24"><path d="M12 20.5s6-5.6 6-10.5a6 6 0 1 0-12 0c0 4.9 6 10.5 6 10.5z"/><circle cx="12" cy="10" r="2.2"/></symbol>' +
    '<symbol id="i-zone" viewBox="0 0 24 24"><circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="1.6"/></symbol>' +
    '<symbol id="i-sliders" viewBox="0 0 24 24"><path d="M5 7h9M18 7h1M5 17h1M10 17h9"/><circle cx="16" cy="7" r="2"/><circle cx="8" cy="17" r="2"/></symbol>' +
    '<symbol id="i-ok" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.5 2.5 5-5.2"/></symbol>' +
    '<symbol id="i-ask" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5" stroke-dasharray="3.2 2.6"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 1.9"/><path d="M12 16.6v.1"/></symbol>' +
    '<symbol id="i-declared" viewBox="0 0 24 24"><path d="M5 19.5h4l9.5-9.5a2.1 2.1 0 0 0-3-3L6 16.5z"/></symbol>' +
    '<symbol id="i-plus" viewBox="0 0 24 24"><path d="M12 6v12M6 12h12"/></symbol>' +
    '<symbol id="i-minus" viewBox="0 0 24 24"><path d="M6 12h12"/></symbol>' +
    '<symbol id="i-close" viewBox="0 0 24 24"><path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/></symbol>' +
    '<symbol id="i-check" viewBox="0 0 24 24"><path d="m5.5 12.5 4 4 9-9.5"/></symbol>' +
    '<symbol id="i-info" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5"/><path d="M12 7.6v.1"/></symbol>' +
    '<symbol id="i-alert" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="M12 7.5v5.5"/><path d="M12 16.4v.1"/></symbol>' +
    '<symbol id="i-ban" viewBox="0 0 24 24"><circle cx="12" cy="12" r="8.5"/><path d="m6 6 12 12"/></symbol>' +
    '<symbol id="i-sprout" viewBox="0 0 24 24"><path d="M12 20v-8"/><path d="M12 12c0-3.5-2.6-6-6.5-6 0 3.6 2.6 6 6.5 6z"/><path d="M12 14c0-3.2 2.3-5.5 6-5.5 0 3.3-2.4 5.5-6 5.5z"/></symbol>' +
    '<symbol id="i-cal-off" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/><path d="m9.5 13 5 5M14.5 13l-5 5"/></symbol>' +
    '<symbol id="i-house" viewBox="0 0 24 24"><path d="M3.5 11 12 4l8.5 7"/><path d="M6 9.5V20h12V9.5"/><path d="M10 20v-5.5h4V20"/></symbol>' +
    '<symbol id="i-paw" viewBox="0 0 24 24"><circle cx="7" cy="10" r="1.8"/><circle cx="10.2" cy="6.4" r="1.8"/><circle cx="13.8" cy="6.4" r="1.8"/><circle cx="17" cy="10" r="1.8"/><path d="M12 11.5c-2.6 0-5 3.2-5 5.3 0 1.6 1.2 2.4 2.6 2.4 1 0 1.6-.5 2.4-.5s1.4.5 2.4.5c1.4 0 2.6-.8 2.6-2.4 0-2.1-2.4-5.3-5-5.3z"/></symbol>' +
    '<symbol id="i-map-off" viewBox="0 0 24 24"><path d="M9 4.5 4 6.5v13l5-2 6 2 5-2v-13l-5 2-6-2z"/><path d="M9 4.5v13M15 6.5v6"/><path d="m3 3 18 18"/></symbol>' +
    '<symbol id="i-list" viewBox="0 0 24 24"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="5" cy="6.5" r="1"/><circle cx="5" cy="12" r="1"/><circle cx="5" cy="17.5" r="1"/></symbol>' +
    '<symbol id="i-people" viewBox="0 0 24 24"><circle cx="9" cy="9" r="3"/><path d="M3.5 18.5c.9-2.6 3-4 5.5-4s4.6 1.4 5.5 4"/><circle cx="16.5" cy="8.5" r="2.4"/><path d="M16 13.6c2.1 0 3.7 1.2 4.5 3.4"/></symbol>' +
    '<symbol id="i-calendar" viewBox="0 0 24 24"><rect x="4" y="5.5" width="16" height="14.5" rx="2.5"/><path d="M8 3.5v4M16 3.5v4M4 10h16"/></symbol>' +
    '<symbol id="i-message" viewBox="0 0 24 24"><path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16a2 2 0 0 1-2-2z"/><path d="M8.5 8.5h7M8.5 11.5h4.5"/></symbol>' +
    '<symbol id="i-draft" viewBox="0 0 24 24"><path d="M14 4H7.5A2.5 2.5 0 0 0 5 6.5v11A2.5 2.5 0 0 0 7.5 20h9a2.5 2.5 0 0 0 2.5-2.5V9z"/><path d="M14 4v5h5"/><path d="M8.5 13h7M8.5 16.5h4"/></symbol>' +
    '<symbol id="i-lock" viewBox="0 0 24 24"><rect x="5" y="10.5" width="14" height="9.5" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></symbol>' +
    '<symbol id="i-food" viewBox="0 0 24 24"><path d="M3.5 12.5h17"/><path d="M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5"/><path d="M7.5 12.5c.6-2.3 2.4-3.6 4.5-3.6s3.9 1.3 4.5 3.6"/></symbol>' +
    '<symbol id="i-food-no" viewBox="0 0 24 24"><path d="M3.5 12.5h17"/><path d="M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5"/><path d="m5 4.5 14 15"/></symbol>' +
    '<symbol id="i-food-unknown" viewBox="0 0 24 24"><path d="M3.5 12.5h17"/><path d="M5 12.5c.4 3.9 3.3 6.5 7 6.5s6.6-2.6 7-6.5"/><path d="M10.2 5.6a1.9 1.9 0 1 1 2.7 1.7c-.6.3-.9.7-.9 1.4"/><path d="M12 10.4v.1"/></symbol>' +
    '<symbol id="i-flask" viewBox="0 0 24 24"><path d="M9.5 3.5h5M10.5 3.5v5.5L5.5 18a1.8 1.8 0 0 0 1.6 2.5h9.8a1.8 1.8 0 0 0 1.6-2.5l-5-9V3.5"/><path d="M8 14.5h8"/></symbol>' +
    "</defs></svg>";
  function sprite() {
    if (document.getElementById("kit-sprite")) return;
    var holder = document.createElement("div");
    holder.id = "kit-sprite";
    holder.innerHTML = SPRITE;
    document.body.insertBefore(holder, document.body.firstChild);
  }
  if (document.body) sprite(); else document.addEventListener("DOMContentLoaded", sprite);

  window.KIT = {
    lang: lang, rtl: lang === "ar", params: params,
    define: define, t: t, tp: tp, apply: apply, el: el, iso: iso, isComposed: isComposed,
    money: money, date: date, range: range, parseISO: parseISO, toISO: toISO, today: today, addDays: addDays,
    href: href, focusables: focusables, trapTab: trapTab, modal: modal, reduced: reduced
  };
})();
