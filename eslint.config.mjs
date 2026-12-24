import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";

// eslint-plugin-jsx-a11y can't be a direct dependency (its peer range excludes ESLint 10), so use the copy eslint-config-next registers.
const jsxA11y = nextVitals.find((c) => c.plugins?.["jsx-a11y"]).plugins[
  "jsx-a11y"
];

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
  // Same files as the next config that registers the plugin, or ESLint 10 says the plugin is missing.
  {
    files: ["**/*.{js,jsx,mjs,ts,tsx,mts,cts}"],
    rules: jsxA11y.flatConfigs.recommended.rules,
  },
  {
    files: ["**/*.{ts,tsx}"],
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      "@typescript-eslint/no-explicit-any": "error",
      "@typescript-eslint/consistent-type-imports": "error",
      "@typescript-eslint/no-floating-promises": "error",
      "@typescript-eslint/no-misused-promises": [
        "error",
        { checksVoidReturn: { attributes: false } },
      ],
      "@typescript-eslint/no-unused-vars": [
        "error",
        { argsIgnorePattern: "^_" },
      ],
      "no-console": ["warn", { allow: ["warn", "error"] }],
      "max-lines": [
        "warn",
        { max: 250, skipBlankLines: true, skipComments: true },
      ],
      "no-restricted-imports": [
        "error",
        {
          patterns: [
            {
              group: ["@/lib/server/*", "!@/lib/server/data"],
              message:
                "Components use @/lib/data. Server components use getServerData from @/lib/server/data.",
            },
          ],
        },
      ],
    },
  },
  // Server entry points.
  {
    files: [
      "lib/server/**",
      "app/api/**",
      "app/login/actions.ts",
      "scripts/**",
      "instrumentation.ts",
      "proxy.ts",
    ],
    rules: { "no-restricted-imports": "off" },
  },
  // shadcn code (compose, don't edit): its Label is a generic wrapper, the htmlFor is set where it is used.
  {
    files: ["components/ui/**"],
    rules: {
      "max-lines": "off",
      "@typescript-eslint/consistent-type-imports": "off",
      "jsx-a11y/label-has-associated-control": "off",
    },
  },
  // .claude/ holds agent tooling scripts, not app code.
  {
    ignores: [
      ".next/**",
      "node_modules/**",
      "coverage/**",
      ".claude/**",
      "graphify-out/**",
    ],
  },
]);

export default eslintConfig;
