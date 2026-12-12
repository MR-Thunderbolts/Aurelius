/** @type {import('tailwindcss').Config} */
export default {
  content: ['./src/**/*.{astro,html,js,jsx,md,mdx,svelte,ts,tsx,vue}'],
  theme: {
    extend: {
      colors: {
        atrum: '#262626',
        denario: '#DCD3FF',
        ostrum: '#351B59',
        bolinus: '#A57AFF',
        aureo: '#D29510',
      },
      fontFamily: {
        sans: ['Oxygen', 'system-ui', 'sans-serif'],
        mono: ['"JetBrains Mono"', 'ui-monospace', 'SFMono-Regular', 'monospace'],
      },
    },
  },
  plugins: [],
};

