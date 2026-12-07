import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  base: process.env.VITE_BASE_PATH || "/prestalab/",
  plugins: [react()],
  server: {
    proxy: {
      "/prestalab-api": {
        target: "http://localhost:8090",
        rewrite: (path) => path.replace(/^\/prestalab-api/, ""),
      },
    },
  },
});
