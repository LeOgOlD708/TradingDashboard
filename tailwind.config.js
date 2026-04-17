/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./index.html",
    "./src/**/*.{js,ts,jsx,tsx}",
  ],
  darkMode: 'class',
  theme: {
    extend: {
      colors: {
        bg: '#0a0b0f',
        surface: '#12141a',
        surface2: '#1a1d27',
        border: '#1e2130',
        green: '#00d09c',
        red: '#e24b4a',
        amber: '#f5a623',
        blue: '#2962ff',
        'text-primary': '#e8eaf0',
        'text-muted': '#8b8fa8',
      },
      fontFamily: {
        mono: ['"IBM Plex Mono"', 'monospace'],
        sans: ['Inter', 'sans-serif'],
      },
    },
  },
  plugins: [],
}
