import { defineConfig } from "vite";
import react from "@vitejs/plugin-react-swc";
import path from "path";
import { VitePWA } from "vite-plugin-pwa";

// https://vitejs.dev/config/
export default defineConfig(() => ({
  server: {
    host: "::",
    port: 8080,
  },
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      // List-only visits should not download the renderer, its CSS or its worker.
      workbox: { globIgnores: ["**/node_modules/**/*", "**/MapLibreMap-*", "**/maplibre-gl-worker-*"] },
      manifest: {
        name: 'ETHALA',
        short_name: 'ETHALA',
        description: 'Pet care in Algeria',
        /* The installed app's chrome and launch screen: the neutral entry
           ground (src/index.css). Inside the app, SpaceTheme repaints the
           theme-color meta to the active space's ground. */
        theme_color: '#F5F3EF',
        background_color: '#F5F3EF',
        icons: [
          { src: '/icons/ethala-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/ethala-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/ethala-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
          { src: '/favicon.svg', sizes: 'any', type: 'image/svg+xml' }
        ]
      }
    }),
  ].filter(Boolean),
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
}));
