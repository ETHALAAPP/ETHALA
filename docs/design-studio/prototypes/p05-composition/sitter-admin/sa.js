/* P05 « Le Fil » — sitter-admin prototypes: shared helpers (vanilla, no network).
   Load in <head>: sets lang/dir before first paint. Page scripts call SA.init(strings). */
(function () {
  "use strict";
  var params = new URLSearchParams(location.search);
  var lang = params.get("lang") === "ar" ? "ar" : "fr";
  var root = document.documentElement;
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  var locale = lang === "ar" ? "ar-DZ" : "fr-DZ";
  var reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  var S = {};

  var ICONS = {
    home: '<path d="M4 10.5 12 4l8 6.5V20H4z"/><path d="M10 20v-5h4v5"/>',
    requests: '<rect x="5" y="4" width="14" height="16" rx="2.5"/><path d="M9 9h6M9 13h6M9 17h3"/>',
    messages: '<path d="M5 6.5A2.5 2.5 0 0 1 7.5 4h9A2.5 2.5 0 0 1 19 6.5v7a2.5 2.5 0 0 1-2.5 2.5H11l-4 3.5V16h0a2 2 0 0 1-2-2z"/>',
    account: '<circle cx="12" cy="9" r="3.5"/><path d="M5.5 19.5c1.2-3 3.7-4.5 6.5-4.5s5.3 1.5 6.5 4.5"/>',
    chev: '<path d="m7 10 5 5 5-5"/>',
    prev: '<path d="m14.5 6-6 6 6 6"/>',
    next: '<path d="m9.5 6 6 6-6 6"/>',
    arrow: '<path d="M5 12h14M13 6l6 6-6 6"/>',
    back: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
    zone: '<circle cx="12" cy="12" r="7.5" stroke-dasharray="3 3"/><circle cx="12" cy="12" r="1.6"/>',
    ok: '<circle cx="12" cy="12" r="8.5"/><path d="m8.3 12.2 2.5 2.5 5-5.2"/>',
    ask: '<circle cx="12" cy="12" r="8.5" stroke-dasharray="3.2 2.6"/><path d="M9.8 9.6a2.3 2.3 0 1 1 3.4 2c-.8.5-1.2 1-1.2 1.9"/><path d="M12 16.6v.1"/>',
    check: '<path d="m5.5 12.5 4.2 4.2 8.8-9.4"/>',
    x: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
    lock: '<rect x="5.5" y="10.5" width="13" height="9.5" rx="2.5"/><path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5"/>',
    info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.2M12 7.8v.1"/>',
    alert: '<path d="M10.3 4.8 3.6 16.6A2 2 0 0 0 5.3 19.6h13.4a2 2 0 0 0 1.7-3L13.7 4.8a2 2 0 0 0-3.4 0z"/><path d="M12 9.5v4M12 16.5v.1"/>',
    clock: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
    undo: '<path d="M9 8H5v-4"/><path d="M5.3 8A8 8 0 1 1 4 12.5"/>',
    refresh: '<path d="M19.2 8.5A7.7 7.7 0 0 0 5.6 7"/><path d="M5 3.8V7.4h3.6"/><path d="M4.8 15.5A7.7 7.7 0 0 0 18.4 17"/><path d="M19 20.2v-3.6h-3.6"/>',
    calendar: '<rect x="4.5" y="5.5" width="15" height="14" rx="2.5"/><path d="M4.5 10h15M9 3.5v4M15 3.5v4"/>',
    search: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4 4"/>',
    exit: '<path d="M14 4.5h4A1.5 1.5 0 0 1 19.5 6v12a1.5 1.5 0 0 1-1.5 1.5h-4"/><path d="M10 8l-4 4 4 4M6 12h9"/>',
    grid: '<rect x="4" y="4" width="7" height="7" rx="1.5"/><rect x="13" y="4" width="7" height="7" rx="1.5"/><rect x="4" y="13" width="7" height="7" rx="1.5"/><rect x="13" y="13" width="7" height="7" rx="1.5"/>',
    users: '<circle cx="9" cy="9" r="3"/><path d="M3.5 19c.8-3 3-4.5 5.5-4.5s4.7 1.5 5.5 4.5"/><path d="M15 6.3a3 3 0 0 1 0 5.4M17 14.8c1.6.6 2.8 2 3.4 4.2"/>',
    flag: '<path d="M6 20.5V4.5"/><path d="M6 5h11l-2.2 3.7L17 12.5H6"/>',
    key: '<circle cx="8" cy="15" r="3.5"/><path d="m10.5 12.5 8.5-8.5M15.5 7.5 18 10M17.5 5.5l2 2"/>',
    eyeoff: '<path d="M4 4l16 16"/><path d="M9.9 5.3A9 9 0 0 1 12 5c5 0 8.5 4.5 9 7-.2 1-.9 2.3-2 3.6M6.4 6.8C4.4 8.1 3.2 10.4 3 12c.5 2.5 4 7 9 7 1.6 0 3-.4 4.2-1"/><path d="M9.9 10a3 3 0 0 0 4.1 4.2"/>',
    shield: '<path d="M12 3.5 5 6v5.5c0 4 3 7.5 7 9 4-1.5 7-5 7-9V6z"/>',
    send: '<path d="M4.5 11.8 19.5 4.5 14.8 19.5l-3-6.4z"/><path d="m11.8 13.1 7.7-8.6"/>',
    doc: '<rect x="5.5" y="3.5" width="13" height="17" rx="2.5"/><path d="M9 8.5h6M9 12h6M9 15.5h3.5"/>',
    hand: '<path d="M8 13V6.5a1.5 1.5 0 0 1 3 0V12M11 11.5V5a1.5 1.5 0 0 1 3 0v6.5M14 11.5V6.5a1.5 1.5 0 0 1 3 0V14a6 6 0 0 1-6 6h-.6a5 5 0 0 1-4-2l-2.6-3.6a1.5 1.5 0 0 1 2.3-1.9L8 14"/>',
    one: '<circle cx="12" cy="12" r="8.5"/><path d="M10.5 9.2 12.6 8v8"/>',
    pencil: '<path d="M5 19.5h4l9.5-9.5a2.1 2.1 0 0 0-3-3L6 16.5z"/>'
  };

  function sprite() {
    if (document.getElementById("sa-sprite")) return;
    var s = '<svg id="sa-sprite" width="0" height="0" style="position:absolute" aria-hidden="true"><defs>';
    Object.keys(ICONS).forEach(function (k) { s += '<symbol id="i-' + k + '" viewBox="0 0 24 24">' + ICONS[k] + "</symbol>"; });
    document.body.insertAdjacentHTML("afterbegin", s + "</defs></svg>");
  }
  function icon(name, cls) { return '<svg class="i ' + (cls || "") + '" aria-hidden="true" focusable="false"><use href="#i-' + name + '"/></svg>'; }

  function esc(v) { return String(v).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  /* Keys starting with "c." are COMPOSED for this prototype (not in src/locales); they render with data-composed. */
  function t(key, vars) {
    var table = S[lang] || {};
    var s = table[key];
    if (s === undefined) { console.warn("missing string", lang, key); s = (S.fr && S.fr[key]) || key; }
    if (vars) Object.keys(vars).forEach(function (k) { s = s.split("{{" + k + "}}").join(vars[k]); });
    /* French typography: a narrow no-break space keeps « : ; ? ! » and guillemets off the start of a line. */
    if (lang === "fr") s = s.replace(/ ([:;?!»])/g, " $1").replace(/« /g, "« ");
    return s;
  }
  function h(key, vars, tag) {
    var text = esc(t(key, vars));
    if (key.indexOf("c.") === 0) return "<" + (tag || "span") + ' data-composed="' + esc(key) + '">' + text + "</" + (tag || "span") + ">";
    return tag ? "<" + tag + ">" + text + "</" + tag + ">" : text;
  }
  function apply(rootEl) {
    (rootEl || document).querySelectorAll("[data-t]").forEach(function (el) {
      var key = el.getAttribute("data-t");
      el.textContent = t(key);
      if (key.indexOf("c.") === 0) el.setAttribute("data-composed", key);
    });
    (rootEl || document).querySelectorAll("[data-t-aria]").forEach(function (el) { el.setAttribute("aria-label", t(el.getAttribute("data-t-aria"))); });
    (rootEl || document).querySelectorAll("[data-t-ph]").forEach(function (el) { el.setAttribute("placeholder", t(el.getAttribute("data-t-ph"))); });
  }

  var money = new Intl.NumberFormat(locale, { style: "currency", currency: "DZD", maximumFractionDigits: 0 });
  function fmtMoney(n) { return money.format(n); }
  function day(offset) { var d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + offset); return d; }
  function fmtDate(d, opts) { return new Intl.DateTimeFormat(locale, opts || { day: "numeric", month: "long", year: "numeric" }).format(d); }
  function fmtRange(a, b) {
    var f = new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" });
    return f.formatRange ? f.formatRange(a, b) : f.format(a) + " – " + f.format(b);
  }
  function iso(d) { return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0"); }

  /* ---- dialogs: open with a short ease-out, Escape and backdrop close, Tab loop, focus restored ---- */
  var FOCUSABLE = 'a[href], button:not([disabled]), textarea, input:not([disabled]), select, [tabindex]:not([tabindex="-1"])';
  function openDialog(d, focusEl) {
    d._return = document.activeElement;
    d.showModal();
    (focusEl || d.querySelector("[autofocus]") || d.querySelector(FOCUSABLE) || d).focus();
    if (reduce.matches) d.classList.add("is-in");
    else requestAnimationFrame(function () { requestAnimationFrame(function () { d.classList.add("is-in"); }); });
  }
  function closeDialog(d, after) {
    if (!d.open) return;
    d.classList.remove("is-in");
    var done = function () {
      d.close();
      var back = d._return;
      if (typeof after === "function") after();
      else if (back && document.contains(back)) back.focus();
    };
    if (reduce.matches) done(); else setTimeout(done, 170);
  }
  function wireDialog(d) {
    d.addEventListener("cancel", function (e) { e.preventDefault(); if (!d.hasAttribute("data-busy")) closeDialog(d); });
    d.addEventListener("click", function (e) { if (e.target === d && !d.hasAttribute("data-busy")) closeDialog(d); });
    d.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return;
      var f = [].slice.call(d.querySelectorAll(FOCUSABLE)).filter(function (el) { return el.offsetParent !== null || el === document.activeElement; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
    d.querySelectorAll("[data-close]").forEach(function (b) { b.addEventListener("click", function () { if (!d.hasAttribute("data-busy")) closeDialog(d); }); });
  }

  /* A simulated transactional write: busy label, then the result. Never a second write while busy. */
  function busy(btn, label, ms, then) {
    if (btn.getAttribute("aria-busy") === "true") return;
    btn._label = btn.innerHTML;
    btn.setAttribute("aria-busy", "true");
    btn.innerHTML = '<span class="spin" aria-hidden="true"></span><span>' + esc(label) + "</span>";
    setTimeout(function () { btn.removeAttribute("aria-busy"); btn.innerHTML = btn._label; then(); }, reduce.matches ? 60 : ms);
  }

  window.SA = {
    lang: lang, params: params, locale: locale, reduce: reduce,
    init: function (strings) { S = strings; sprite(); apply(); },
    t: t, h: h, esc: esc, icon: icon, apply: apply,
    fmtMoney: fmtMoney, fmtDate: fmtDate, fmtRange: fmtRange, day: day, iso: iso,
    openDialog: openDialog, closeDialog: closeDialog, wireDialog: wireDialog, busy: busy
  };
})();
