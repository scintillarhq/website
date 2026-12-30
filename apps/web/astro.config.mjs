// @ts-check
import { defineConfig } from 'astro/config';
import autoprefixer from 'autoprefixer';
import tailwindcss from 'tailwindcss';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  // global.css already imports all three Tailwind 3 layers.
  vite: {
    // Astro preview serves this extensionless static file without a MIME type.
    // Hand it straight back to Vite's static server, without forwarding traffic.
    preview: {
      proxy: {
        '^/\\.well-known/api-catalog(?:\\?|$)': {
          bypass(req, res) {
            res?.setHeader('Content-Type', 'application/linkset+json; charset=utf-8');
            return req.url;
          },
        },
      },
    },
    css: {
      postcss: { plugins: [tailwindcss(), autoprefixer()] },
    },
  },
  // Dev-only overlay (Menu / Inspect / Audit) — not needed for this marketing site
  devToolbar: { enabled: false },
});
