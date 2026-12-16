// The host configuration owns React, TanStack Start, Tailwind and Worker bundling.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
import { VitePWA } from "vite-plugin-pwa";
export default defineConfig({
  tanstackStart: { server: { entry: "server" } },
  vite: {
    plugins: [
      VitePWA({
        strategies: "generateSW",
        outDir: "dist/client",
        filename: "sw.js",
        registerType: "autoUpdate",
        injectRegister: null,
        devOptions: { enabled: false },
        integration: { closeBundleOrder: "post" },
        manifest: {
          name: "Treino",
          short_name: "Treino",
          lang: "pt-BR",
          start_url: "/",
          scope: "/",
          display: "standalone",
          theme_color: "#0B0B0F",
          background_color: "#0B0B0F",
          icons: [
            { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
            { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
            { src: "/icon-maskable.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
          ],
        },
        workbox: {
          navigateFallback: null,
          skipWaiting: true,
          clientsClaim: true,
          globPatterns: ["**/*.{js,css,png,ico,woff2,webmanifest}"],
          runtimeCaching: [
            {
              urlPattern: ({ request, url }) =>
                (request.mode === "navigate" ||
                  (request.headers.get("Accept") === "text/html" &&
                    ["/", "/treinos", "/historico", "/progresso", "/perfil", "/exercicios", "/treino/ativo", "/treino/concluido"].includes(
                      url.pathname,
                    ))) &&
                !url.pathname.startsWith("/~oauth") &&
                !url.pathname.startsWith("/api/"),
              handler: "NetworkFirst",
              options: {
                cacheName: "treino-pages",
                networkTimeoutSeconds: 4,
                expiration: { maxEntries: 20 },
              },
            },
            {
              urlPattern: ({ url }) =>
                url.hostname === "raw.githubusercontent.com" &&
                url.pathname.startsWith("/yuhonas/free-exercise-db/"),
              handler: "CacheFirst",
              options: {
                cacheName: "treino-exercise-media",
                expiration: { maxEntries: 400, maxAgeSeconds: 60 * 60 * 24 * 90 },
                cacheableResponse: { statuses: [0, 200] },
              },
            },
            {
              urlPattern: ({ url, sameOrigin }) =>
                sameOrigin && /\/assets\/.*-[\w-]+\.(js|css|woff2)$/.test(url.pathname),
              handler: "CacheFirst",
              options: { cacheName: "treino-assets", expiration: { maxEntries: 100 } },
            },
          ],
        },
      }),
    ],
  },
});
