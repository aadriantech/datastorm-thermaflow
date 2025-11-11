import js from '@eslint/js';
import ts from '@typescript-eslint/eslint-plugin';
import tsParser from '@typescript-eslint/parser';
import svelte from 'eslint-plugin-svelte';
import prettier from 'eslint-config-prettier';
import globals from 'globals';

export default [
	js.configs.recommended,
	{
		files: ['**/*.{ts,tsx}'],
		languageOptions: {
			parser: tsParser,
			parserOptions: {
				ecmaVersion: 2020,
				sourceType: 'module',
				extraFileExtensions: ['.svelte']
			},
			globals: {
				...globals.browser,
				...globals.es2017,
				...globals.node
			}
		},
		plugins: {
			'@typescript-eslint': ts
		},
		rules: {
			...ts.configs.recommended.rules,
			'@typescript-eslint/no-unused-vars': ['error', { argsIgnorePattern: '^_' }],
			'no-unused-vars': ['error', { argsIgnorePattern: '^_' }]
		}
	},
	...svelte.configs['flat/recommended'],
	{
		files: ['**/*.svelte'],
		languageOptions: {
			parserOptions: {
				parser: tsParser
			},
			globals: {
				...globals.browser,
				...globals.es2017
			}
		},
		rules: {
			'svelte/require-each-key': 'off', // Allow each blocks without keys for simple iterations
			'no-unused-vars': ['error', { argsIgnorePattern: '^_' }] // Allow underscore-prefixed unused args
		}
	},
	{
		files: ['tests/**/*.{ts,tsx}', 'tests/**/*.svelte'],
		languageOptions: {
			globals: {
				...globals.browser,
				...globals.node,
				...globals.es2017
			}
		},
		rules: {
			'@typescript-eslint/no-unused-vars': 'off', // Allow unused vars in tests
			'@typescript-eslint/no-explicit-any': 'off', // Allow any in tests
			'@typescript-eslint/no-this-alias': 'off', // Allow this aliasing in mocks
			'@typescript-eslint/ban-ts-comment': 'off', // Allow @ts-nocheck in tests
			'no-undef': 'off', // Vitest globals like expect are auto-imported
			'no-unused-vars': 'off' // Allow unused vars in tests
		}
	},
	prettier,
	{
		ignores: ['build/', '.svelte-kit/', 'dist/', 'node_modules/']
	}
];
