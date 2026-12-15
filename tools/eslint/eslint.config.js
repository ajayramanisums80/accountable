// The lint rules for the frontend, the end-to-end tests and the Node scripts
// (docs/coding/coding_applicability.md section 2). This file lives here, next
// to its own TypeScript 6, because typescript-eslint can't use the project's
// TypeScript 7. The root eslint.config.js only points here.
import js from "@eslint/js";
import tseslint from "typescript-eslint";
import reactHooks from "eslint-plugin-react-hooks";
import jsxA11y from "eslint-plugin-jsx-a11y";
import react from "eslint-plugin-react";
import globals from "globals";

// CS-GEN-03: no function goes over a cyclomatic complexity of 15.
const MAX_COMPLEXITY = 15;

const everyFile = {
  rules: {
    complexity: ["error", MAX_COMPLEXITY],
    // SEC-WEB-19: no code built from strings at run time.
    "no-eval": "error",
    "no-implied-eval": "error",
    "no-new-func": "error",
  },
};

export default tseslint.config(
  {
    ignores: ["**/node_modules/**", "**/dist/**", "test-results/**", "playwright-report/**", "data/**", "tmp/**"],
  },
  {
    files: ["frontend/**/*.{ts,tsx}", "e2e/**/*.ts", "playwright.config.ts"],
    extends: [js.configs.recommended, ...tseslint.configs.recommended, everyFile],
  },
  {
    files: ["frontend/src/**/*.{ts,tsx}"],
    extends: [reactHooks.configs.flat.recommended, jsxA11y.flatConfigs.recommended],
    plugins: { react },
    settings: { react: { version: "detect" } },
    languageOptions: { globals: globals.browser },
    rules: {
      // SEC-WEB-20: React encodes all output; raw HTML would bypass that.
      "react/no-danger": "error",
    },
  },
  {
    files: ["frontend/*.ts", "e2e/**/*.ts", "playwright.config.ts"],
    languageOptions: { globals: globals.node },
  },
  {
    files: ["scripts/**/*.mjs", "eslint.config.js", "tools/eslint/eslint.config.js"],
    extends: [js.configs.recommended, everyFile],
    languageOptions: { globals: globals.node },
  },
);
