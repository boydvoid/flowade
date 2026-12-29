import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      "@": new URL("./src", import.meta.url).pathname,
      "@shared": new URL("./shared", import.meta.url).pathname,
    },
  },
  clearScreen: false,
  // desktop/main.ts opens this port. IPv4 only, so another server can't share it unseen.
  server: { host: "127.0.0.1", port: 1460, strictPort: true },
});
