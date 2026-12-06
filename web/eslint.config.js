import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import reactHooks from 'eslint-plugin-react-hooks';
import vitest from '@vitest/eslint-plugin';
import playwright from 'eslint-plugin-playwright';
import globals from 'globals';

const noTimeWaits = {
  selector: "CallExpression[callee.name='setTimeout'], CallExpression[callee.property.name='setTimeout']",
  message: 'No time-based waits in tests. Wait for elements or state instead.',
};

export default tseslint.config(
  // Old dashboard (plain JS, no build) is linted only by its node tests until task 419.
  { ignores: ['dist/', 'node_modules/', 'graphify-out/', 'test-results/', 'playwright-report/', '**/*.js', '**/*.mjs'] },
  {
    files: ['**/*.{ts,tsx}'],
    extends: [js.configs.recommended, ...tseslint.configs.strict],
    plugins: { 'react-hooks': reactHooks },
    languageOptions: { globals: globals.browser },
    rules: {
      ...reactHooks.configs.recommended.rules,
      '@typescript-eslint/no-explicit-any': 'error',
      'no-restricted-syntax': ['error', {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: 'Never use dangerouslySetInnerHTML. Render text as React text.',
      }],
      'no-restricted-imports': ['error', {
        paths: [{ name: '@supabase/supabase-js', message: 'Only src/services/supabase.ts imports @supabase/supabase-js.' }],
      }],
    },
  },
  {
    files: ['src/services/supabase.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/**/*.test.{ts,tsx}'],
    plugins: { vitest },
    rules: {
      ...vitest.configs.recommended.rules,
      'vitest/max-expects': ['error', { max: 1 }],
      'no-restricted-syntax': ['error', noTimeWaits, {
        selector: "JSXAttribute[name.name='dangerouslySetInnerHTML']",
        message: 'Never use dangerouslySetInnerHTML. Render text as React text.',
      }],
    },
    languageOptions: { globals: vitest.environments.env.globals },
  },
  {
    files: ['e2e/**/*.ts'],
    ...playwright.configs['flat/recommended'],
    rules: {
      ...playwright.configs['flat/recommended'].rules,
      'playwright/no-wait-for-timeout': 'error',
      'playwright/max-expects': ['error', { max: 1 }],
      'no-restricted-syntax': ['error', noTimeWaits],
    },
  },
);
