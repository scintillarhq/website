// @ts-check
import { defineConfig } from 'astro/config';
import autoprefixer from 'autoprefixer';
import tailwindcss from 'tailwindcss';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  // global.css already imports all three Tailwind 3 layers.
  vite: {
    css: {
      postcss: { plugins: [tailwindcss(), autoprefixer()] },
    },
  },
  // Dev-only overlay (Menu / Inspect / Audit) — not needed for this marketing site
  devToolbar: { enabled: false },
});
