/**
 * THE FIRST SCREEN, IN THE PAGE ITSELF (rule 13).
 *
 * index.html used to be empty until 290 KB of code had come, then asked for
 * the words, then for the screen, then for its picture: four waits in a row.
 * This plugin writes into the built page, once the file names are known:
 *
 *  - for everyone: which words and which screen this address needs, fetched
 *    beside the code instead of after it;
 *  - on a first visit: the welcome's own title and picture, in the visitor's
 *    language, drawn with the welcome's own style sheet at the very place the
 *    screen puts them. `src/lib/start.ts` lifts this cover off the screen.
 *
 * It is a picture, not the page: hidden from assistive technology, and no
 * control is shown before it works. The markup follows
 * `src/pages/onboarding/Welcome.tsx`; `e2e/ethala-20-first-screen.mjs` compares the two.
 */
import { readFileSync } from "node:fs";
import type { Plugin } from "vite";

const LANGUAGES = ["en", "fr", "ar"] as const;
type Piece = { type: string; fileName: string; facadeModuleId?: string | null; imports?: string[]; isEntry?: boolean; originalFileNames?: string[]; viteMetadata?: { importedCss: Set<string> } };

/* Runs in the page, as it is parsed. Plain and short on purpose. */
const SCRIPT = String.raw`(function (files, words, art) {
  var root = document.documentElement, kept = null, known = "";
  try { kept = localStorage.getItem("nidz.lang"); known = localStorage.getItem("nidz.demo"); } catch (e) { /* a guest */ }
  /* The rule of src/i18n.ts: the choice made, else the device's, else English. */
  var lang = [kept].concat([].slice.call(navigator.languages || [navigator.language]))
    .map(function (l) { return String(l).split("-")[0]; })
    .filter(function (l) { return words[l]; })[0] || "en";
  root.lang = lang;
  root.dir = lang === "ar" ? "rtl" : "ltr";
  var guest = known === null, path = location.pathname;
  var first = path === "/welcome" || (guest && path === "/") ? "welcome" : path === "/" ? "home" : path === "/sitter/feed" ? "feed" : "";
  var link = function (rel, href, more) {
    var l = document.createElement("link");
    for (var k in more) l[k] = more[k];
    l.rel = rel; l.href = href;
    document.head.appendChild(l);
    return l;
  };
  if (guest && first === "welcome") {
    /* Where the app would send them (pages/Index.tsx), without passing by it. */
    if (path === "/") history.replaceState(null, "", "/welcome");
    var w = words[lang], sheets = 0;
    link("preload", art.hero, { as: "image", imageSrcset: art.heroSet, imageSizes: art.heroSizes, fetchPriority: "high" });
    var draw = function () {
      if (--sheets || !document.body || document.querySelector("#root > *")) return;
      var c = document.createElement("div");
      c.id = "first-picture"; c.inert = true; c.setAttribute("aria-hidden", "true");
      c.innerHTML = '<div class="welcome min-h-dvh"><div class="welcome-paper"><header class="welcome-wrap welcome-header">' +
        '<span class="flex items-center gap-2.5 welcome-logo"><img class="brand-mark shrink-0 object-contain size-[2.125rem]" width="34" height="34" alt="" src="' + art.logo + '"><span class="font-semibold tracking-[0.06em] text-[1.0625rem] text-foreground">' + w.name + '</span></span></header>' +
        '<main><section class="welcome-wrap entry-hero"><div><h1><span>' + w.lead + '</span> <span>' + w.rest + '</span></h1><p>' + w.intro + '</p></div>' +
        '<span class="entry-hero-art welcome-hero-stage"><span class="welcome-hero-frame">' +
        '<img class="welcome-plaque" width="618" height="831" alt="" sizes="' + art.plaqueSizes + '" srcset="' + art.plaqueSet + '">' +
        '<img class="welcome-hero-people" width="1327" height="1014" alt="" fetchpriority="high" sizes="' + art.heroSizes + '" srcset="' + art.heroSet + '">' +
        '</span></span><span class="welcome-scroll"></span></section></main></div></div>';
      document.body.appendChild(c);
    };
    files.welcome.css.forEach(function (href) { sheets++; link("stylesheet", href).onload = draw; });
  }
  [files.words[lang]].concat(first ? files[first].js : []).forEach(function (href) { link("modulepreload", href); });
  if (first && !(guest && first === "welcome")) files[first].css.forEach(function (href) { link("preload", href, { as: "style" }); });
})`;

export function firstScreen(): Plugin {
  return {
    name: "ethala-first-screen",
    apply: "build",
    transformIndexHtml: {
      order: "post",
      handler(html, { bundle }) {
        if (!bundle) return html;
        const pieces = Object.values(bundle) as unknown as Piece[];
        const find = (source: string) => {
          const piece = pieces.find((p) => p.type === "chunk" && p.facadeModuleId?.endsWith(source));
          if (!piece) throw new Error(`first-screen: no file for ${source}`);
          return piece;
        };
        const asset = (name: string) => {
          const piece = pieces.find((p) => p.type === "asset" && p.originalFileNames?.some((f) => f.endsWith(name)));
          if (!piece) throw new Error(`first-screen: no picture ${name}`);
          return `/${piece.fileName}`;
        };
        const page = (source: string) => {
          const js: string[] = [], css: string[] = [];
          const visit = (piece: Piece) => {
            if (piece.isEntry || js.includes(`/${piece.fileName}`)) return;
            js.push(`/${piece.fileName}`);
            piece.viteMetadata?.importedCss.forEach((sheet) => css.push(`/${sheet}`));
            piece.imports?.forEach((name) => visit(bundle[name] as unknown as Piece));
          };
          visit(find(source));
          return { js, css };
        };
        const files = {
          words: Object.fromEntries(LANGUAGES.map((l) => [l, `/${find(`/locales/${l}.json`).fileName}`])),
          welcome: page("/onboarding/Welcome.tsx"),
          home: page("/pages/Index.tsx"),
          feed: page("/sitter/SitterFeed.tsx"),
        };
        const words = Object.fromEntries(LANGUAGES.map((l) => {
          const { common, entry } = JSON.parse(readFileSync(`src/locales/${l}.json`, "utf8"));
          return [l, { name: common.appName, lead: entry.titleLead, rest: entry.titleRest.replace(new RegExp(`${entry.highlight}.*`), "<mark>$&</mark>"), intro: entry.welcomeIntro }];
        }));
        const set = (stem: string, widths: number[]) => widths.map((w) => `${asset(`${stem}-${w}.webp`)} ${w}w`).join(", ");
        const art = {
          logo: asset("ethala-logo-transparent.svg"),
          hero: asset("welcome-woman-480.webp"),
          heroSet: set("welcome-woman", [480, 720, 960, 1327]),
          heroSizes: "(min-width: 720px) min(44vw, 604px), 95vw",
          plaqueSet: set("ethala-plaque", [309, 618]),
          plaqueSizes: "(min-width: 720px) min(13vw, 182px), 29vw",
        };
        const data = [files, words, art].map((x) => JSON.stringify(x).replaceAll("</", "<\\/")).join(",");
        /* Before the style sheets: a script after them waits for them. */
        const at = html.search(/<(script type="module"|link rel="(modulepreload|stylesheet)")/);
        if (at < 0) throw new Error("first-screen: no code in the page");
        return `${html.slice(0, at)}<script>${SCRIPT}(${data});</script>\n    ${html.slice(at)}`;
      },
    },
  };
}
