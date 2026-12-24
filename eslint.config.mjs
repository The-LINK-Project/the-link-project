import { dirname } from "path";
import { fileURLToPath } from "url";
import { FlatCompat } from "@eslint/eslintrc";

const compat = new FlatCompat({
    baseDirectory: dirname(fileURLToPath(import.meta.url)),
});

const eslintConfig = [
    {
        ignores: [
            "node_modules/**",
            ".next/**",
            "out/**",
            "build/**",
            "public/**",
            "next-env.d.ts",
        ],
    },
    ...compat.extends("next/core-web-vitals", "next/typescript"),
    {
        // `next build` runs ESLint and an error fails the deploy. The code from
        // before linting was set up breaks these rules in many places, so they
        // warn for now. Turn one back into an error once its warnings are gone.
        rules: {
            "@typescript-eslint/no-explicit-any": "warn",
            "@typescript-eslint/no-require-imports": "warn",
            "@typescript-eslint/no-wrapper-object-types": "warn",
            "react/no-unescaped-entities": "warn",
        },
    },
    {
        files: ["tests/**"],
        rules: { "@next/next/no-assign-module-variable": "off" },
    },
];

export default eslintConfig;
