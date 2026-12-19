// @ts-check
import { defineConfig } from 'astro/config';
import tailwind from '@astrojs/tailwind';

// https://astro.build/config
export default defineConfig({
  output: 'static',
  integrations: [tailwind({ applyBaseStyles: false })],
  // Dev-only overlay (Menu / Inspect / Audit) — not needed for this marketing site
  devToolbar: { enabled: false },
});
