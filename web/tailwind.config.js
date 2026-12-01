/** Design-Tokens abWeb Gastro (Marca abWeb). Farben hier ändern. */
export default {
  content: ['./index.html', './src/**/*.{js,jsx}'],
  theme: {
    extend: {
      colors: {
        bg: '#050a18', panel: '#070e22', card: '#0d1836', card2: '#0a1229',
        line: '#1d2d55', line2: '#24345f', ink: '#e8edf5', mut: '#93a0b8', silver: '#c9d1dc',
        blue: { DEFAULT: '#2f7bff', 2: '#5ea0ff', deep: '#1d4fc4' }, cyan: '#27d5ff',
        good: '#2fbf71', warn: '#e8a93a', bad: '#ff6b6b',
      },
      fontFamily: {
        head: ['"Inter Tight"', 'Inter', 'system-ui', 'sans-serif'],
        body: ['Inter', 'system-ui', 'sans-serif'],
      },
      borderRadius: { bento: '26px' },
      boxShadow: { glow: '0 0 40px -12px #2f7bff', lift: '0 24px 60px -30px #2f7bff' },
      screens: { xs: '420px' },
    },
  },
}
