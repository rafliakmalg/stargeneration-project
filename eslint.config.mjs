import { defineConfig, globalIgnores } from "eslint/config";
import nextVitals from "eslint-config-next/core-web-vitals";
import nextTs from "eslint-config-next/typescript";
import stylistic from "@stylistic/eslint-plugin";
import perfectionist from "eslint-plugin-perfectionist";

const eslintConfig = defineConfig([
  ...nextVitals,
  ...nextTs,
  // Code style preference:
  // props, destructured props, object keys and type members are
  // one per line once there are two or more, sorted alphabetically.
  {
    plugins: {
      "@stylistic": stylistic,
      perfectionist,
    },
    rules: {
      "@stylistic/indent": [
        "error",
        2,
      ],
      "@stylistic/jsx-closing-bracket-location": [
        "error",
        "tag-aligned",
      ],
      "@stylistic/jsx-first-prop-new-line": [
        "error",
        "multiprop",
      ],
      "@stylistic/jsx-indent-props": [
        "error",
        2,
      ],
      "@stylistic/jsx-max-props-per-line": [
        "error",
        {
          maximum: 1,
          when: "always",
        },
      ],
      "@stylistic/object-curly-newline": [
        "error",
        {
          ObjectExpression: {
            consistent: true,
            minProperties: 2,
            multiline: true,
          },
          ObjectPattern: {
            consistent: true,
            minProperties: 2,
            multiline: true,
          },
          TSInterfaceBody: {
            consistent: true,
            minProperties: 2,
            multiline: true,
          },
          TSTypeLiteral: {
            consistent: true,
            minProperties: 2,
            multiline: true,
          },
        },
      ],
      "@stylistic/object-property-newline": [
        "error",
        {
          allowAllPropertiesOnSameLine: false,
        },
      ],
      "perfectionist/sort-interfaces": [
        "error",
        {
          ignoreCase: true,
          type: "alphabetical",
        },
      ],
      "perfectionist/sort-jsx-props": [
        "error",
        {
          ignoreCase: true,
          type: "alphabetical",
        },
      ],
      "perfectionist/sort-object-types": [
        "error",
        {
          ignoreCase: true,
          type: "alphabetical",
        },
      ],
      "perfectionist/sort-objects": [
        "error",
        {
          ignoreCase: true,
          type: "alphabetical",
        },
      ],
    },
  },
  // Override default ignores of eslint-config-next.
  globalIgnores([
    // Default ignores of eslint-config-next:
    ".next/**",
    "out/**",
    "build/**",
    "next-env.d.ts",
  ]),
]);

export default eslintConfig;
