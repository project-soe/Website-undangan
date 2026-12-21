import type { Config } from "tailwindcss";

const config: Config = {
  content: ["./src/**/*.{js,ts,jsx,tsx,mdx}"],
  theme: {
    extend: {
      colors: {
        ink: "#171717",
        muted: "#737373",
        canvas: "#f7f7f5",
        accent: "#9b7653",
      },
    },
  },
  plugins: [],
};

export default config;
