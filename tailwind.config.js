/** @type {import('tailwindcss').Config} */
module.exports = {
  content: ["./app/**/*.{ts,tsx,js,jsx}", "./components/**/*.{ts,tsx}", "./lib/**/*.{ts,tsx}"],
  theme: {
    extend: {
      colors: {
        brand: { 50:"#fff8eb",100:"#feeac7",200:"#fdd28a",300:"#fcb44d",400:"#fb9a24",500:"#f57a0b",600:"#d95806",700:"#b43c09",800:"#922f0f",900:"#782810" },
        ink: { 900:"#0f1720", 800:"#1b2633", 700:"#2a3747", 600:"#475569", 500:"#64748b", 300:"#cbd5e1", 200:"#e2e8f0", 100:"#f1f5f9", 50:"#f8fafc" },
      },
      fontFamily: { sans: ["ui-sans-serif","system-ui","-apple-system","Segoe UI","Roboto","Helvetica Neue","Arial","sans-serif"] },
    },
  },
  plugins: [],
}
