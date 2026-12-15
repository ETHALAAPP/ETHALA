/* P05 shared-spaces runtime: language and space from the address, the app's strings, the main navigation,
   the confirmation dialog, simulated saves and the « États » panel. Vanilla, no network. */
(function () {
  "use strict";
  var html = document.documentElement;
  var params = new URLSearchParams(location.search);
  var ES = (window.ES = {});
  var LANGS = ["fr", "ar", "en"];
  ES.params = params;

  ES.TODAY = "2026-12-11"; /* fixed so captures are reproducible; the app uses the real date */
  ES.space = params.get("space") === "sitter" ? "sitter" : "owner";
  html.setAttribute("data-space", ES.space);
  ES.lang = LANGS.indexOf(params.get("lang")) >= 0 ? params.get("lang") : "fr";
  ES.langExplicit = LANGS.indexOf(params.get("lang")) >= 0;
  ES.failSaves = false;
  try { if (sessionStorage.getItem("p05.reduceMotion") === "1") html.setAttribute("data-reduce-motion", ""); } catch (e) {}

  function applyDir() { html.lang = ES.lang; html.dir = ES.lang === "ar" ? "rtl" : "ltr"; }
  applyDir();

  /* ------------------------------------------------------------ strings */
  function dict(lng) {
    var a = (window.APP_STR || {})[lng] || {}, c = (window.COMPOSED_STR || {})[lng] || {};
    return function (k) { return k in c ? c[k] : a[k]; };
  }
  ES.raw = function (key) {
    var v = dict(ES.lang)(key);
    if (v == null) v = dict("fr")(key);
    if (v == null) { console.warn("missing string", key); v = key; }
    return v;
  };
  ES.esc = function (s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); };
  /** HTML of a string; vars are HTML already (escape or <bdi> them before passing). */
  ES.t = function (key, vars) {
    var s = ES.esc(ES.raw(key));
    return vars ? s.replace(/\{\{(\w+)\}\}/g, function (m, k) { return vars[k] != null ? vars[k] : m; }) : s;
  };
  ES.plural = function (base, count, vars) {
    var form = new Intl.PluralRules(ES.lang).select(count);
    var key = base + "_" + (count === 0 && dict(ES.lang)(base + "_zero") != null ? "zero" : form);
    if (dict(ES.lang)(key) == null) key = base + "_other";
    return ES.t(key, Object.assign({ count: ES.num(count) }, vars || {}));
  };
  ES.attrs = function (key) {
    return ' data-key="' + key + '"' + (key.indexOf("x.") === 0 ? " data-composed" : "") + (key.indexOf("p.") === 0 ? " data-proto" : "");
  };
  /** The string wrapped in its own element, carrying its key (and data-composed when composed). */
  ES.s = function (key, vars, tag) { tag = tag || "span"; return "<" + tag + ES.attrs(key) + ">" + ES.t(key, vars) + "</" + tag + ">"; };
  ES.text = function (key, vars) { var d = document.createElement("div"); d.innerHTML = ES.t(key, vars); return d.textContent; };
  ES.bdi = function (s) { return "<bdi>" + ES.esc(s) + "</bdi>"; };
  /** For text-only places (placeholder, aria-label, title): Unicode isolates, as src/utils/format.ts `isolate`. */
  ES.iso = function (s) { return "\u2068" + s + "\u2069"; };
  ES.num = function (n) { return new Intl.NumberFormat(ES.lang + "-DZ").format(n); };

  /* Static markup: data-t / data-t-label / data-t-ph carry a key. */
  ES.applyStatic = function (root) {
    (root || document).querySelectorAll("[data-t]").forEach(function (el) {
      var k = el.getAttribute("data-t"); el.innerHTML = ES.t(k); el.setAttribute("data-key", k);
      if (k.indexOf("x.") === 0) el.setAttribute("data-composed", ""); if (k.indexOf("p.") === 0) el.setAttribute("data-proto", "");
    });
    (root || document).querySelectorAll("[data-t-label]").forEach(function (el) { el.setAttribute("aria-label", ES.text(el.getAttribute("data-t-label"))); });
    (root || document).querySelectorAll("[data-t-ph]").forEach(function (el) { el.setAttribute("placeholder", ES.text(el.getAttribute("data-t-ph"))); });
  };

  /* ------------------------------------------------------------ formats (same Intl calls as src/utils) */
  function fromISO(iso) { var p = iso.slice(0, 10).split("-").map(Number); return new Date(p[0], p[1] - 1, p[2]); }
  ES.fromISO = fromISO;
  ES.date = function (iso) { return new Intl.DateTimeFormat(ES.lang + "-DZ", { day: "numeric", month: "long" }).format(fromISO(iso)); };
  ES.range = function (a, b) { return a === b ? ES.date(a) : ES.date(a) + " – " + ES.date(b); };
  ES.dzd = function (n) { return new Intl.NumberFormat(ES.lang + "-DZ", { style: "currency", currency: "DZD", maximumFractionDigits: 0 }).format(n); };
  ES.rel = function (isoDateTime) {
    var now = new Date(fromISO(ES.TODAY).getTime() + 12 * 3600 * 1000), then = new Date(isoDateTime);
    var s = Math.round((then - now) / 1000), a = Math.abs(s);
    var rtf = new Intl.RelativeTimeFormat(ES.lang + "-DZ", { numeric: "auto", style: "short" });
    if (a < 3600) return rtf.format(Math.round(s / 60), "minute");
    if (a < 86400) return rtf.format(Math.round(s / 3600), "hour");
    if (a < 7 * 86400) return rtf.format(Math.round(s / 86400), "day");
    return ES.date(isoDateTime);
  };

  /* ------------------------------------------------------------ addresses */
  ES.query = function (extra) {
    var q = new URLSearchParams();
    if (ES.langExplicit) q.set("lang", ES.lang);
    if (ES.space === "sitter") q.set("space", "sitter");
    Object.keys(extra || {}).forEach(function (k) { if (extra[k] != null) q.set(k, extra[k]); });
    var s = q.toString(); return s ? "?" + s : "";
  };
  ES.href = function (page, extra) { return page + ES.query(extra); };
  /** Update this page's address; push for a navigation the Back button should undo. */
  ES.go = function (extra, push) {
    var url = location.pathname + ES.query(extra);
    if (push) history.pushState(extra, "", url); else history.replaceState(extra, "", url);
  };
  ES.isDesktop = function () { return window.matchMedia("(min-width: 1024px)").matches; };
  /** Runs fn only when the layout really crosses the desktop breakpoint (a viewport change that does not cross it,
      such as a full-page capture, must not re-render and wipe transient feedback). */
  ES.onBreakpoint = function (fn) {
    var mq = window.matchMedia("(min-width: 1024px)"), last = mq.matches;
    mq.addEventListener("change", function () { if (mq.matches !== last) { last = mq.matches; fn(); } });
  };
  ES.HOME = "../../p03-directions/le-fil/discovery.html"; /* owner Accueil › Explorer sketch (P03) */

  /* ------------------------------------------------------------ icons (Lucide grammar, authored) */
  var I = {
    home: '<path d="M3.5 10.5 12 3.8l8.5 6.7"/><path d="M5.5 9v11.5h13V9"/><path d="M9.8 20.5v-5.8h4.4v5.8"/>',
    requests: '<rect x="8" y="2.5" width="8" height="4" rx="1"/><path d="M16 4.5h2a2 2 0 0 1 2 2v13.5a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V6.5a2 2 0 0 1 2-2h2"/><path d="M12 11h4M12 16h4M8 11h.01M8 16h.01"/>',
    messages: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/>',
    account: '<path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/>',
    info: '<circle cx="12" cy="12" r="10"/><path d="M12 16v-4M12 8h.01"/>',
    check: '<path d="M20 6 9 17l-5-5"/>',
    clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>',
    calx: '<rect x="3" y="4" width="18" height="18" rx="2"/><path d="M16 2v4M8 2v4M3 10h18M10 14l4 4M14 14l-4 4"/>',
    ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
    undo: '<path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>',
    x: '<path d="M18 6 6 18M6 6l12 12"/>',
    arrow: '<path d="M5 12h14M12 5l7 7-7 7"/>',
    back: '<path d="M19 12H5M12 19l-7-7 7-7"/>',
    chev: '<path d="m9 18 6-6-6-6"/>',
    pencil: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4Z"/>',
    bed: '<path d="M2 4v16M2 8h18a2 2 0 0 1 2 2v10M2 17h20M6 8v9"/>',
    bell: '<path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9"/><path d="M10.3 21a1.94 1.94 0 0 0 3.4 0"/>',
    shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="m9 12 2 2 4-4"/>',
    sliders: '<path d="M21 4h-7M10 4H3M21 12h-9M8 12H3M21 20h-5M12 20H3M14 2v4M8 10v4M16 18v4"/>',
    pin: '<path d="M20 10c0 5-5.5 10.2-7.4 11.8a1 1 0 0 1-1.2 0C9.5 20.2 4 15 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
    buoy: '<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="m4.9 4.9 4.3 4.3M14.8 14.8l4.3 4.3M14.8 9.2l4.3-4.3M4.9 19.1l4.3-4.3"/>',
    file: '<path d="M15 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V7Z"/><path d="M14 2v4a2 2 0 0 0 2 2h4M16 13H8M16 17H8M10 9H8"/>',
    usercog: '<circle cx="10" cy="7" r="4"/><path d="M10.3 15H7a4 4 0 0 0-4 4v2"/><circle cx="18" cy="18" r="2.5"/><path d="M18 13.8v1.7M18 20.5v1.7M22.2 18h-1.7M15.5 18h-1.7"/>',
    alert: '<circle cx="12" cy="12" r="10"/><path d="M12 8v4M12 16h.01"/>',
    download: '<path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4M7 10l5 5 5-5M12 15V3"/>',
    logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
    trash: '<path d="M3 6h18M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"/>',
    flask: '<path d="M9 3h6M10 3v6.5L4.5 19a1.5 1.5 0 0 0 1.3 2h12.4a1.5 1.5 0 0 0 1.3-2L14 9.5V3"/><path d="M7 15h10"/>',
    globe: '<circle cx="12" cy="12" r="10"/><path d="M2 12h20M12 2a15 15 0 0 1 0 20M12 2a15 15 0 0 0 0 20"/>',
    question: '<path d="M7.9 20A9 9 0 1 0 4 16.1L2 22Z"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
    inbox: '<path d="M22 12h-6l-2 3h-4l-2-3H2"/><path d="M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11z"/>',
    copy: '<rect x="8" y="8" width="14" height="14" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
    lock: '<rect x="5" y="11" width="14" height="10" rx="2.5"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/>',
  };
  var MIRROR = { arrow: 1, back: 1, chev: 1, undo: 1 };
  ES.icon = function (name, cls) {
    return '<svg class="icon' + (MIRROR[name] ? " mirror" : "") + (cls ? " " + cls : "") + '" viewBox="0 0 24 24" aria-hidden="true" focusable="false">' + I[name] + "</svg>";
  };
  /** Knot states: done (filled), current (lower half), upcoming (neutral ring). Never the only cue. */
  ES.knot = function (state) {
    var fill = state === "done" ? '<circle class="fill" cx="8" cy="8" r="5"/>' : state === "current" ? '<path class="fill" d="M3 8a5 5 0 0 0 10 0z"/>' : "";
    return '<svg class="knot" viewBox="0 0 16 16" aria-hidden="true" focusable="false"><circle class="ring" cx="8" cy="8" r="5"/>' + fill + "</svg>";
  };

  /* ------------------------------------------------------------ main navigation */
  ES.renderNav = function (current) {
    var label = ES.space === "sitter" ? "nav.sitterLabel" : "nav.ownerLabel";
    var items = [
      { id: "home", key: "nav.home", icon: "home", href: ES.HOME },
      { id: "requests", key: "nav.myRequests", icon: "requests", href: ES.href("requests.html") },
      { id: "messages", key: "nav.messages", icon: "messages", href: ES.href("messages.html") },
      { id: "account", key: "nav.account", icon: "account", href: ES.href("settings.html") },
    ];
    function link(it, bottom) {
      var cur = it.id === current ? ' aria-current="page"' : "";
      var ic = ES.icon(it.icon);
      return '<li><a href="' + it.href + '"' + cur + ">" + (bottom ? '<span class="pip">' + ic + "</span>" : ic) + ES.s(it.key) + "</a></li>";
    }
    var top = document.getElementById("topbar");
    top.innerHTML =
      '<a class="brand" href="' + ES.HOME + '" aria-label="' + ES.esc(ES.text("common.appName") + " — " + ES.text("nav.home")) + '">' +
      '<img src="../../../../../src/assets/brand/ethala-logo-transparent.svg" alt="" width="34" height="34"><span>ETHALA</span></a>' +
      '<nav aria-label="' + ES.esc(ES.text(label)) + '"><ul class="navtabs">' + items.map(function (i) { return link(i, false); }).join("") + "</ul></nav>" +
      '<p class="space-chip">' + ES.t("space.current", { space: "<strong" + ES.attrs("space." + ES.space) + ">" + ES.t("space." + ES.space) + "</strong>" }) + "</p>";
    var bottom = document.getElementById("bottombar");
    bottom.setAttribute("aria-label", ES.text(label));
    bottom.innerHTML = "<ul>" + items.map(function (i) { return link(i, true); }).join("") + "</ul>";
  };

  /* ------------------------------------------------------------ confirmation dialog */
  var dlg;
  /** Resolves true when confirmed. Escape, the dismiss button or the backdrop resolve false; focus returns to the trigger. */
  ES.confirm = function (o) {
    return new Promise(function (resolve) {
      if (!dlg) {
        dlg = document.createElement("dialog");
        dlg.className = "confirm";
        dlg.setAttribute("aria-labelledby", "dlg-title");
        dlg.setAttribute("aria-describedby", "dlg-body");
        document.body.appendChild(dlg);
        dlg.addEventListener("keydown", function (e) {
          if (e.key !== "Tab") return;
          var f = dlg.querySelectorAll("button"), first = f[0], last = f[f.length - 1];
          if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
          else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
        });
      }
      var trigger = o.trigger || document.activeElement;
      dlg.innerHTML =
        '<h2 id="dlg-title"' + ES.attrs(o.titleKey) + ">" + ES.t(o.titleKey, o.vars) + "</h2>" +
        '<p class="body" id="dlg-body"' + ES.attrs(o.bodyKey) + ">" + ES.t(o.bodyKey, o.vars) + "</p>" +
        '<div class="actions"><button type="button" class="pill pill--quiet pill--sm" data-act="no"' + ES.attrs(o.dismissKey) + ">" + ES.t(o.dismissKey) + "</button>" +
        '<button type="button" class="pill pill--sm' + (o.tone === "ending" ? " pill--ending" : "") + '" data-act="yes"' + ES.attrs(o.confirmKey) + ">" + ES.t(o.confirmKey) + "</button></div>";
      function done(v) {
        dlg.onclick = null; dlg.oncancel = null;
        dlg.close();
        if (trigger && trigger.isConnected) trigger.focus();
        resolve(v);
      }
      dlg.onclick = function (e) {
        var b = e.target.closest("[data-act]");
        if (b) return done(b.getAttribute("data-act") === "yes");
        if (e.target === dlg) {
          var r = dlg.getBoundingClientRect();
          if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) done(false);
        }
      };
      dlg.oncancel = function (e) { e.preventDefault(); done(false); };
      dlg.showModal();
      dlg.querySelector('[data-act="no"]').focus(); /* the safe choice first */
    });
  };

  /* ------------------------------------------------------------ simulated transactional save (useSave / useAction) */
  ES.save = function () {
    return new Promise(function (resolve, reject) { setTimeout(function () { ES.failSaves ? reject(new Error("storage")) : resolve(); }, 750); });
  };
  ES.savingHTML = function () { return '<span class="spin" aria-hidden="true"></span>' + ES.s("x.saving"); };
  ES.savedHTML = function (inner) { return '<span class="ok">' + ES.icon("check") + "</span><span>" + inner + "</span>"; };
  /** SaveFeedback (existing component): group named by title + reason, focused, retry as a quiet pill; input kept. */
  ES.failHTML = function (id, titleKey, bodyKey) {
    return '<div class="fb" role="group" tabindex="-1" id="' + id + '" aria-labelledby="' + id + '-t" aria-describedby="' + id + '-b">' + ES.icon("alert") +
      '<div><h4 id="' + id + '-t"' + ES.attrs(titleKey) + ">" + ES.t(titleKey) + '</h4><p id="' + id + '-b"' + ES.attrs(bodyKey) + ">" + ES.t(bodyKey) + "</p>" +
      '<button type="button" class="pill pill--quiet pill--sm" data-retry' + ES.attrs("save.retry") + ">" + ES.t("save.retry") + "</button></div></div>";
  };

  /* A refused write stays on screen until it is retried or the person moves on: it is state, not decoration,
     so a re-render (language, breakpoint) puts it back in its slot. */
  ES.fail = null;
  ES.showFail = function (slotId, id, titleKey, bodyKey, retry) {
    ES.fail = { slot: slotId, id: id, titleKey: titleKey, bodyKey: bodyKey, retry: retry };
    ES.restoreFail();
    var fb = document.getElementById(id); if (fb) fb.focus();
    return fb;
  };
  ES.restoreFail = function () {
    if (!ES.fail) return;
    var s = document.getElementById(ES.fail.slot);
    if (s && !document.getElementById(ES.fail.id)) s.innerHTML = ES.failHTML(ES.fail.id, ES.fail.titleKey, ES.fail.bodyKey);
  };
  ES.clearFail = function () {
    if (ES.fail) { var s = document.getElementById(ES.fail.slot); if (s) s.innerHTML = ""; }
    ES.fail = null;
  };
  document.addEventListener("click", function (e) {
    if (!e.target.closest("[data-retry]") || !ES.fail) return;
    var f = ES.fail; ES.clearFail(); f.retry();
  });

  /* ------------------------------------------------------------ « États » panel (prototype tooling) */
  ES.renderStates = function (extra, onChange) {
    var box = document.getElementById("states");
    if (!box) return;
    var langLinks = LANGS.map(function (l) {
      var q = new URLSearchParams(location.search); q.set("lang", l);
      return '<a href="?' + q.toString() + '" lang="' + l + '"' + (l === ES.lang ? ' aria-current="true"' : "") + ">" + ES.t("x.lang." + l) + "</a>";
    }).join(" · ");
    var spaceLinks = ["owner", "sitter"].map(function (s) {
      var q = new URLSearchParams(location.search); if (s === "sitter") q.set("space", "sitter"); else q.delete("space");
      return '<a href="?' + q.toString() + '"' + (s === ES.space ? ' aria-current="true"' : "") + ">" + ES.t("space." + s) + "</a>";
    }).join(" · ");
    box.innerHTML = '<details' + (box.hasAttribute("data-open") ? " open" : "") + "><summary>" + ES.s("p.states") + "</summary>" +
      (extra || []).map(function (x) { return '<label><input type="checkbox" data-state="' + x.id + '"' + (x.checked ? " checked" : "") + ">" + ES.s(x.key) + "</label>"; }).join("") +
      '<label><input type="checkbox" data-state="composed"' + (html.hasAttribute("data-show-composed") ? " checked" : "") + ">" + ES.s("p.composed") + "</label>" +
      "<p>" + ES.s("common.language") + " : " + langLinks + "</p><p>" + ES.s("p.ground") + " : " + spaceLinks + "</p>" +
      (ES.space === "sitter" && ES.sitterNote ? "<p>" + ES.s("p.sitterNote") + "</p>" : "") +
      "<p>" + ES.s("p.footer") + "</p></details>";
    box.querySelector("details").addEventListener("toggle", function (e) { if (e.target.open) box.setAttribute("data-open", ""); else box.removeAttribute("data-open"); });
    box.querySelectorAll("[data-state]").forEach(function (input) {
      input.addEventListener("change", function () {
        var id = input.getAttribute("data-state");
        if (id === "composed") { if (input.checked) html.setAttribute("data-show-composed", ""); else html.removeAttribute("data-show-composed"); return; }
        if (id === "fail") ES.failSaves = input.checked;
        if (onChange) onChange(id, input.checked);
      });
    });
  };

  ES.setLang = function (l) { ES.lang = l; ES.langExplicit = true; applyDir(); };

  /** Re-render without losing the keyboard's place: the focused element is found again by id or data-focus. */
  ES.keepFocus = function (fn) {
    var a = document.activeElement, sel = null;
    if (a && a !== document.body) {
      if (a.id) sel = "#" + CSS.escape(a.id);
      else if (a.getAttribute("data-focus")) sel = '[data-focus="' + a.getAttribute("data-focus") + '"]';
    }
    fn();
    if (sel) { var b = document.querySelector(sel); if (b && b !== document.activeElement) b.focus({ preventScroll: true }); }
  };

  /** Tabs (the app's Segmented): roving tabindex, arrows follow reading direction, Home/End. */
  ES.tabKeys = function (list, onPick) {
    list.addEventListener("keydown", function (e) {
      var tabs = Array.prototype.slice.call(list.querySelectorAll('[role="tab"]'));
      var i = tabs.indexOf(document.activeElement); if (i < 0) return;
      var fwd = html.dir === "rtl" ? "ArrowLeft" : "ArrowRight", bwd = html.dir === "rtl" ? "ArrowRight" : "ArrowLeft", n = null;
      if (e.key === fwd) n = (i + 1) % tabs.length; else if (e.key === bwd) n = (i - 1 + tabs.length) % tabs.length;
      else if (e.key === "Home") n = 0; else if (e.key === "End") n = tabs.length - 1;
      if (n == null) return;
      e.preventDefault(); onPick(tabs[n].getAttribute("data-tab"));
    });
  };
})();
