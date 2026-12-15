/// <reference types="vitest/config" />
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { viteAllowedHosts } from "./allowedHosts";

const apiPort = process.env.API_PORT ?? "8000";
const port = Number(process.env.FRONTEND_PORT ?? "5173");
const repoRoot = fileURLToPath(new URL("..", import.meta.url));
// Host names besides localhost that Vite answers to, such as crm.example.com
// when the app is published under its own domain name. The backend reads the
// same variable with the same rules. See docs/security_fix.md.
const allowedHosts = viteAllowedHosts(process.env.ACCOUNTABLE_ALLOWED_HOSTS);

export default defineConfig({
  plugins: [react()],
  server: {
    port,
    strictPort: true,
    allowedHosts,
    // Open the browser only for npm run dev, never for the tests.
    open: process.env.ACCOUNTABLE_OPEN_BROWSER === "1" ? "/" : false,
    proxy: {
      "/api": { target: `http://127.0.0.1:${apiPort}`, changeOrigin: false },
    },
    // The stage list lives in shared/stages.json, outside this folder.
    fs: { allow: [repoRoot] },
  },
  preview: { allowedHosts },
  test: {
    environment: "jsdom",
    setupFiles: ["./src/test/setup.ts"],
    css: false,
    // A test left with .only would quietly skip all the others, so refuse it.
    allowOnly: false,
    coverage: {
      enabled: true,
      provider: "v8",
      reporter: ["text-summary"],
      // The app code. Test helpers are left out because they're tests, and
      // main.tsx because it has no logic: it only sets up and mounts the app (exception
      // CEXC-02 in docs/coding/coding_applicability.md).
      include: ["src/**/*.{ts,tsx}", "allowedHosts.ts"],
      exclude: ["src/**/*.test.{ts,tsx}", "src/test/**", "src/main.tsx"],
      // The floor (CS-TST-04; docs/STANDARDS.md section 4, decision 1): the
      // figures measured on 2026-12-15, cut to whole percents. It only goes up:
      // raise it when tests for real logic raise the figures.
      thresholds: { statements: 46, branches: 44, functions: 41, lines: 47 },
    },
  },
});
