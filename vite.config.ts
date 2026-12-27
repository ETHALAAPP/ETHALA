import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { execSync } from "node:child_process";
import { VitePWA } from "vite-plugin-pwa";
import { firstScreen } from "./scripts/first-screen";

/** ETHALA 1.5 (D17): the build identifier shown in Paramètres, injected at
    build time — the UTC date and the short commit (« -dirty » when the tree
    had local changes), or `dev` on the dev server. Never hand-edited: a
    hand-edited constant is how « 1.0 » ended up on a 1.5 build (OWN-018). */
function buildId(command: "build" | "serve"): string {
  if (command !== "build") return "dev";
  const date = new Date().toISOString().slice(0, 10);
  try {
    const commit = execSync("git describe --always --dirty --abbrev=7", { stdio: ["ignore", "pipe", "ignore"] })
      .toString()
      .trim();
    return commit ? `${date} · ${commit}` : date;
  } catch {
    return date;
  }
}

// https://vitejs.dev/config/
export default defineConfig(({ command }) => ({
  define: {
    __ETHALA_BUILD__: JSON.stringify(buildId(command)),
  },
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      /* Registered by the app once the first screen is complete (App.tsx):
         keeping files for offline must not slow down the one being opened. */
      injectRegister: false,
      /* A new version takes over at once: said here, because the plugin only
         assumes it when it registers the worker itself. A visit without the
         map does not download the renderer, its CSS or its worker. */
      workbox: { skipWaiting: true, clientsClaim: true, globIgnores: ["**/node_modules/**/*", "**/MapLibreMap-*", "**/maplibre-gl-worker-*"],
        /* The app's pictures, each kept the first time it is shown and never
           asked for again: the name of the file changes with the picture. The
           zellige has a fixed name, so it is checked behind the page's back. */
        runtimeCaching: [
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && /^\/assets\/.+\.(webp|svg|png|jpe?g)$/.test(url.pathname),
            handler: "CacheFirst",
            options: { cacheName: "ethala-pictures", expiration: { maxEntries: 120, purgeOnQuotaError: true }, cacheableResponse: { statuses: [200] } },
          },
          {
            urlPattern: ({ url, sameOrigin }) => sameOrigin && url.pathname.startsWith("/textures/"),
            handler: "StaleWhileRevalidate",
            options: { cacheName: "ethala-textures", expiration: { maxEntries: 8 }, cacheableResponse: { statuses: [200] } },
          },
        ],
      },
      manifest: {
        name: 'ETHALA',
        short_name: 'ETHALA',
        description: 'Pet care in Algeria',
        /* The installed app's chrome and launch screen: the neutral entry
           ground (src/index.css). Inside the app, SpaceTheme repaints the
           theme-color meta to the active space's ground. */
        theme_color: '#F2F2F2',
        background_color: '#F2F2F2',
        icons: [
          { src: '/icons/ethala-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/ethala-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/ethala-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      }
    }),
    firstScreen(),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
