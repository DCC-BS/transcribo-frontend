import { varlockVitePlugin } from "@varlock/vite-integration";

// https://nuxt.com/docs/api/configuration/nuxt-config
export default defineNuxtConfig({
    compatibilityDate: "2024-11-01",
    // components are grouped in topic subfolders but referenced by bare name
    components: [{ path: "~/components", pathPrefix: false }],
    extends: [
        ["github:DCC-BS/nuxt-layers/backend_communication", { install: true }],
        ["github:DCC-BS/nuxt-layers/health_check", { install: true }],
        ["github:DCC-BS/nuxt-layers/feedback-control", { install: true }],
        ["github:DCC-BS/nuxt-layers/logger"],
        ["github:DCC-BS/nuxt-layers/dcc-app-config"],
    ],
    routeRules: {
        "/api/ping": {
            cors: true,
            headers: {
                "Cache-Control": "no-store",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Methods": "GET",
                "Access-Control-Allow-Headers":
                    "Origin, Content-Type, Accept, Authorization, X-Requested-With",
                "Access-Control-Allow-Credentials": "true",
            },
        },
    },
    runtimeConfig: {
        apiUrl: process.env.NUXT_API_URL,
        useDummyData: process.env.DUMMY || "",
        // Max concurrent transcription uploads before the server returns 429.
        maxConcurrentTranscriptions:
            Number(process.env.NUXT_MAX_CONCURRENT_TRANSCRIPTIONS) || 20,
        public: {
            logger: {
                // Override at runtime with NUXT_PUBLIC_LOGGER_LOGLEVEL. Production
                // images default to info, so an unset runtime var is not debug.
                loglevel:
                    process.env.NODE_ENV === "production"
                        ? "info"
                        : process.env.LOG_LEVEL || "debug",
            },
        },
        feedback: {
            repo: "Feedback",
            repoOwner: "DCC-BS",
            project: "Transcribo",
            githubToken: process.env.NUXT_FEEDBACK_GITHUB_TOKEN,
        },
    },
    nitro: {
        routeRules: {
            // Ensure cross-origin isolation in production so ffmpeg.wasm can use SharedArrayBuffer
            "/**": {
                headers: {
                    "Cross-Origin-Opener-Policy": "same-origin",
                    "Cross-Origin-Embedder-Policy": "require-corp",
                    // Restrict embedding to same-origin resources which works for files in /public
                    "Cross-Origin-Resource-Policy": "same-origin",
                },
            },
        },
    },
    vite: {
        plugins: [varlockVitePlugin({ ssrInjectMode: "resolved-env" })],
        optimizeDeps: {
            include: [
                "pino",
                "vue-konva",
                "@dcc-bs/communication.bs.js",
                "uuid",
                "zod",
                "@mohtasham/md-to-docx",
                "@tiptap/core",
                "@tiptap/pm/model",
                "@tiptap/pm/state",
                "@tiptap/pm/view",
                "@tiptap/vue-3",
            ],
            exclude: ["@ffmpeg/ffmpeg", "@ffmpeg/util", "@vueuse/core"],
        },
        server: {
            headers: {
                "Cross-Origin-Opener-Policy": "same-origin",
                "Cross-Origin-Embedder-Policy": "require-corp",
            },
            fs: {
                allow: [".."],
            },
        },
        worker: {
            format: "es",
        },
        // Configure proper MIME types for WebAssembly files
        build: {
            rollupOptions: {
                external: [/ffmpeg-core/],
            },
            target: "es2020",
        },
        resolve: {
            alias: {
                dexie: "dexie/dist/dexie.mjs",
            },
        },
    },
    app: {
        head: {
            titleTemplate: "Transcribo",
            htmlAttrs: {
                lang: "de",
            },
            meta: [
                { charset: "utf-8" },
                {
                    name: "viewport",
                    content: "width=device-width, initial-scale=1",
                },
                {
                    name: "apple-mobile-web-app-title",
                    content: "Transcribo",
                },
                { name: "application-name", content: "Transcribo" },
            ],
            link: [
                { rel: "icon", type: "image/x-icon", href: "/favicon.ico" },
                {
                    rel: "icon",
                    type: "image/svg+xml",
                    href: "/favicon.svg",
                },
                {
                    rel: "icon",
                    type: "image/png",
                    sizes: "32x32",
                    href: "/favicon-32x32.png",
                },
                {
                    rel: "icon",
                    type: "image/png",
                    sizes: "16x16",
                    href: "/favicon-16x16.png",
                },
                {
                    rel: "apple-touch-icon",
                    sizes: "180x180",
                    href: "/apple-touch-icon.png",
                },
            ],
        },
    },
    ui: {
        colorMode: false,
    },
    icon: {
        // Bundle specific collections server-side to avoid remote Iconify fetches
        serverBundle: {
            collections: ["lucide"],
        },
    },
    // Disable Bunny Fonts provider to avoid external fetches/errors
    fonts: {
        providers: {
            bunny: false,
        },
    },
    modules: [
        "@nuxt/ui",
        "@nuxtjs/i18n",
        "@dcc-bs/common-ui.bs.js",
        "@dcc-bs/event-system.bs.js",
        "@dcc-bs/audio-recorder.bs.js",
        "@vite-pwa/nuxt",
        "@nuxtjs/mdc",
        "motion-v/nuxt",
    ],
    typescript: {
        strict: true,
        typeCheck: false,
    },
    devtools: { enabled: false },
    // Bug: https://github.com/nuxt/ui/issues/6118
    hooks: {
        "imports:extend"(imports) {
            for (let i = imports.length - 1; i >= 0; i--) {
                const e = imports[i];
                if (
                    e?.name === "options" &&
                    typeof e.from === "string" &&
                    e.from.includes(
                        "@nuxt/ui/dist/runtime/composables/useResizable",
                    )
                ) {
                    imports.splice(i, 1);
                }
            }
        },
    },
    css: ["~/assets/css/main.css"],
    // localization
    i18n: {
        locales: [
            {
                code: "en",
                name: "English",
                file: "en.json",
            },
            {
                code: "de",
                name: "Deutsch",
                file: "de.json",
            },
        ],
        defaultLocale: "de",
        strategy: "no_prefix",
        detectBrowserLanguage: {
            useCookie: true,
            cookieKey: "i18n_redirected",
            redirectOn: "no prefix",
            alwaysRedirect: false,
        },
    },
    pwa: {
        devOptions: {
            enabled: false,
        },
        registerType: "autoUpdate",
        // @dcc-bs/common-ui.bs.js >= 2.2 bundles pdf.js (~2.5 MB lazy chunk),
        // which is over workbox's 2 MiB default and fails the build.
        // @vite-pwa/nuxt 2 takes this option at the top level, not in `workbox`.
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
        workbox: {
            globPatterns: ["**/*.{js,css,html,png,jpg,jpeg,svg,wasm,ico}"],
            globIgnores: ["dev-sw-dist/**/*"],
            navigateFallback: "/",
            navigateFallbackDenylist: [/^\/transcription\/.*/, /^\/task\/.*/],
            clientsClaim: true,
            skipWaiting: true,
            // @vite-pwa/nuxt 1 enabled this by default; 2 no longer does.
            cleanupOutdatedCaches: true,
            runtimeCaching: [
                {
                    urlPattern: /\/favicon\.ico$/,
                    handler: "CacheFirst",
                    options: {
                        cacheName: "favicon-cache",
                        expiration: {
                            maxEntries: 1,
                            maxAgeSeconds: 7 * 24 * 60 * 60, // 1 week
                        },
                    },
                },
            ],
        },
        client: {
            periodicSyncForUpdates: 60 * 10, // 10 minutes
        },
        manifest: {
            name: "Transcribo BS",
            short_name: "Transcribo BS",
            description: "Speech-to-text transcription tool",
            theme_color: "#8c4a92",
            background_color: "#FFFFFF",
            display: "standalone",
            icons: [
                {
                    src: "/android-chrome-192x192.png",
                    sizes: "192x192",
                    type: "image/png",
                    purpose: "any",
                },
                {
                    src: "/android-chrome-512x512.png",
                    sizes: "512x512",
                    type: "image/png",
                    purpose: "any",
                },
                {
                    src: "/android-chrome-512x512.png",
                    sizes: "512x512",
                    type: "image/png",
                    purpose: "maskable",
                },
            ],
        },
    },
});
