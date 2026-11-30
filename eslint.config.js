import js from "@eslint/js";
import { defineConfig, globalIgnores } from "eslint/config";
import { importX } from "eslint-plugin-import-x";
import reactHooks from "eslint-plugin-react-hooks";
import globals from "globals";
import tseslint from "typescript-eslint";

export default defineConfig([
	globalIgnores([
		".parcel-cache/**",
		"dist/**",
	]),

	{
		files: ["**/*.{js,mjs,cjs,jsx,ts,mts,cts,tsx}"],

		extends: [
			js.configs.recommended,
			tseslint.configs.recommended,
		],
		plugins: {
			import: importX,
		},

		languageOptions: {
			ecmaVersion: 2022,
			sourceType: "module",
			globals: globals.browser,
		},

		rules: {
			"import/extensions": [
				"error",
				"ignorePackages",
				{ checkTypeImports: true },
			],
		},
	},

	{
		files: ["**/*.{ts,mts,cts,tsx}"],
		extends: [tseslint.configs.recommendedTypeCheckedOnly],
		languageOptions: {
			parserOptions: {
				projectService: true,
				tsconfigRootDir: import.meta.dirname,
			},
		},
	},

	{
		files: ["**/*.{jsx,tsx}"],
		extends: [reactHooks.configs.flat.recommended],
	},

	{
		// Mocks, spies, and asymmetric matchers are idiomatic in tests but trip these rules.
		files: ["**/*.test.{ts,tsx}", "**/*.test-d.ts", "src/test-helpers.ts"],
		rules: {
			"@typescript-eslint/require-await": "off",
			"@typescript-eslint/unbound-method": "off",
			"@typescript-eslint/no-unsafe-assignment": "off",
			"@typescript-eslint/no-unsafe-member-access": "off",
		},
	},
]);
