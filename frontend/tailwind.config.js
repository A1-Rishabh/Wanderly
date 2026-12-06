const withOpacity = (varName) => `rgb(var(${varName}) / <alpha-value>)`;

/** @type {import('tailwindcss').Config} */
export default {
  darkMode: 'class',
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        canvas: withOpacity('--color-canvas'),
        surface: withOpacity('--color-surface'),
        'slate-bg': withOpacity('--color-canvas'),
        'subtle-border': withOpacity('--color-border'),
        primary: {
          DEFAULT: withOpacity('--color-primary'),
          hover: withOpacity('--color-primary-hover'),
          light: withOpacity('--color-primary-light'),
        },
        accent: {
          DEFAULT: withOpacity('--color-accent'),
          hover: withOpacity('--color-accent-hover'),
          light: withOpacity('--color-accent-light'),
        },
        ink: withOpacity('--color-ink'),
        muted: withOpacity('--color-muted'),
        status: {
          confirmed: '#16A34A',
          pending: '#D97706',
          cancelled: '#DC2626',
          completed: '#2563EB',
        },
      },
      fontFamily: {
        sans: ['Inter', 'system-ui', 'sans-serif'],
        heading: ['"Plus Jakarta Sans"', 'Inter', 'system-ui', 'sans-serif'],
        display: ['"Playfair Display"', 'Georgia', 'serif'],
      },
    },
  },
  plugins: [],
};
