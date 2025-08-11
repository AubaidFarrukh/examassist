/** @format */

import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": path.resolve(__dirname, "./src"),
    },
  },
  server: {
    port: 3000,
    proxy: {
      "/api": {
        target: "https://s9qv88aef8.execute-api.eu-west-2.amazonaws.com/prod",
        changeOrigin: true,
        secure: true,
        rewrite: (path) => {
          console.log(`Proxying: ${path} -> target${path}`);
          return path;
        },
      },
    },
  },
  build: {
    sourcemap: false,
    minify: "terser",
  },
});
