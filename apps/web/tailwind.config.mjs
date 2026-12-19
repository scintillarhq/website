/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        canvas: 'rgb(var(--canvas-rgb) / <alpha-value>)',
        surface: 'rgb(var(--surface-rgb) / <alpha-value>)',
        'muted-band': 'rgb(var(--surface-muted-rgb) / <alpha-value>)',
        line: 'rgb(var(--line-rgb) / <alpha-value>)',
        ink: 'rgb(var(--text-rgb) / <alpha-value>)',
        muted: 'rgb(var(--text-muted-rgb) / <alpha-value>)',
        hero: {
          DEFAULT: 'rgb(var(--hero-canvas-rgb) / <alpha-value>)',
          ink: 'rgb(var(--hero-text-rgb) / <alpha-value>)',
        },
        brand: {
          DEFAULT: 'rgb(var(--brand-rgb) / <alpha-value>)',
          hover: 'rgb(var(--brand-hover-rgb) / <alpha-value>)',
          on: 'rgb(var(--on-brand-rgb) / <alpha-value>)',
        },
        qc: 'rgb(var(--qc-rgb) / <alpha-value>)',
      },
      fontFamily: {
        sora: ['"Sora Variable"', '"Source Han Sans SC"', '"Noto Sans SC"', 'sans-serif'],
        sans: ['"Source Han Sans SC"', '"Noto Sans SC"', '"Sora Variable"', 'sans-serif'],
      },
    },
  },
  plugins: [],
};
