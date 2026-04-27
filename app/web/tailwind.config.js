/** @type {import('tailwindcss').Config} */
export default {
  content: [
    "./src/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        navy: {
          DEFAULT: '#1B3A5C',
          dark: '#0f2540',
          light: '#2a5580',
        },
        amber: {
          editorial: '#E85D04',
          light: '#fb923c',
        },
        editorial: {
          bg: '#F8F9FA',
          text: '#1A1A2E',
          muted: '#6B7280',
          border: '#E5E7EB',
        },
      },
      fontFamily: {
        sans: ['"Noto Sans TC"', 'system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'sans-serif'],
      },
      letterSpacing: {
        editorial: '0.08em',
        wide: '0.12em',
      },
    },
  },
  plugins: [],
}
