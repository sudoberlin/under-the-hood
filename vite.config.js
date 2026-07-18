import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    // Mirrors the serverless function so "Fetch arXiv" works in `npm run dev` too.
    proxy: {
      "/api/arxiv": {
        target: "https://export.arxiv.org",
        changeOrigin: true,
        rewrite: (p) => p.replace(/^\/api\/arxiv/, "/api/query"),
      },
    },
  },
});
