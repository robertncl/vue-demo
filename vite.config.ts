import { fileURLToPath, URL } from 'node:url'

import { defineConfig, type Plugin } from 'vite'
import vue from '@vitejs/plugin-vue'
import vueJsx from '@vitejs/plugin-vue-jsx'
import vueDevTools from 'vite-plugin-vue-devtools'

// Deny by default, then allow what the production bundle uses: same-origin
// scripts, styles, fonts and requests. Frames, workers, media, plugins and
// manifests aren't used, so they stay blocked. `data:` is needed for images because Vite inlines small
// assets (the logo) as data URIs.
//
// Trusted Types closes off DOM injection: browsers that support it refuse a plain
// string wherever markup or script could run (innerHTML, script.src). Vue's own
// `vue` policy, which it uses for compiled static templates, is the only one allowed.
//
// Applied at build time only: the dev server relies on inline scripts and a
// websocket for HMR, which this policy would block.
//
// Note `frame-ancestors` is deliberately absent — browsers ignore it in a meta
// tag. src/lib/frameGuard.ts stops the app starting inside another site's page;
// where the CDN/host allows it, also send `frame-ancestors 'self'` as a response
// header, which blocks the frame before anything loads.
const csp = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "img-src 'self' data:",
  "font-src 'self'",
  "connect-src 'self'",
  "base-uri 'self'",
  "form-action 'self'",
  "require-trusted-types-for 'script'",
  'trusted-types vue',
].join('; ')

function cspPlugin(): Plugin {
  return {
    name: 'inject-csp',
    apply: 'build',
    transformIndexHtml(html) {
      return {
        html,
        tags: [
          {
            tag: 'meta',
            attrs: { 'http-equiv': 'Content-Security-Policy', content: csp },
            injectTo: 'head-prepend',
          },
        ],
      }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    vue(),
    vueJsx(),
    vueDevTools(),
    cspPlugin(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
})
