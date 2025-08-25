import nextConfig from "eslint-config-next/core-web-vitals";

/** @type {import('eslint').Linter.Config[]} */
const eslintConfig = [
  ...nextConfig,
  {
    rules: {
      // Allow unused vars prefixed with _
      "@typescript-eslint/no-unused-vars": [
        "warn",
        { argsIgnorePattern: "^_", varsIgnorePattern: "^_" },
      ],
      // Allow explicit any in specific cases
      "@typescript-eslint/no-explicit-any": "warn",
      // Allow img elements (we use Next Image where needed)
      "@next/next/no-img-element": "off",
    },
  },
];

export default eslintConfig;
