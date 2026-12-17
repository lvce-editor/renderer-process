import { defineConfig } from 'eslint/config'
import * as config from '@lvce-editor/eslint-config'

export default defineConfig([
  ...config.default,
  {
    files: ['**/*.ts'],
    rules: {
      '@typescript-eslint/no-explicit-any': 'off',
      '@typescript-eslint/ban-ts-comment': 'off',
      '@typescript-eslint/no-unsafe-member-access': 'off',
      '@typescript-eslint/no-unsafe-assignment': 'off',
      '@typescript-eslint/no-unsafe-call': 'off',
      '@typescript-eslint/no-unsafe-return': 'off',
      'no-case-declarations': 'off',
      '@typescript-eslint/no-unsafe-argument': 'off',
      '@typescript-eslint/restrict-template-expressions': 'off',
      '@typescript-eslint/no-unused-vars': 'off',
      '@typescript-eslint/restrict-plus-operands': 'off',
      '@typescript-eslint/no-unnecessary-condition': 'off',
      '@typescript-eslint/require-await': 'off',
      '@typescript-eslint/no-dynamic-delete': 'off',
      '@typescript-eslint/prefer-readonly-parameter-types': 'off',
      'prefer-destructuring': 'off',
      'unicorn/no-for-loop': 'off',

      '@typescript-eslint/no-deprecated': 'off',
      '@typescript-eslint/explicit-function-return-type': 'off',
      'unicorn/prefer-global-this': 'off',
      'perfectionist/sort-imports': 'off',
      '@typescript-eslint/no-floating-promises': 'off',
      'unicorn/empty-brace-spaces': 'off',
      'no-useless-escape': 'off',
      'unicorn/error-message': 'off',
      'jest/no-identical-title': 'off',
      'jest/no-disabled-tests': 'off',
      'jest/expect-expect': 'off',
      '@typescript-eslint/unbound-method': 'off',
      'unicorn/prefer-spread': 'off',
      '@typescript-eslint/await-thenable': 'off',
      'unicorn/no-empty-file': 'off',
      'no-fallthrough': 'off',
      'unicorn/prefer-query-selector': 'off',
      'unicorn/no-array-method-this-argument': 'off',
      'unicorn/prefer-export-from': 'off',
      'unicorn/prefer-regexp-test': 'off',
      'no-empty': 'off',
      'no-duplicate-case': 'off',
      'unicorn/numeric-separators-style': 'off',
      'unicorn/consistent-function-scoping': 'off',
      '@typescript-eslint/no-unused-expressions': 'off',
      'jest/no-restricted-jest-methods': 'off',
      'unicorn/require-module-specifiers': 'off',
      '@cspell/spellchecker': 'off',

      '@typescript-eslint/only-throw-error': 'off',
    },
  },
  {
    // Browser tests run under node:test with raw Playwright and esbuild bundles,
    // not the test-with-playwright harness that the e2e plugin rules target.
    files: ['packages/e2e/browser/**/*.ts'],
    languageOptions: {
      globals: {
        document: 'readonly',
        requestAnimationFrame: 'readonly',
        WheelEvent: 'readonly',
      },
    },
    rules: {
      'e2e/no-imports': 'off',
      'e2e/no-direct-click': 'off',
      'unicorn/no-global-object-property-assignment': 'off',
      'unicorn/no-top-level-assignment-in-function': 'off',
    },
  },
  {
    // The browser tests import `chromium` from `playwright` directly, which
    // `@lvce-editor/test-with-playwright` does not expose.
    files: ['packages/e2e/package.json'],
    rules: {
      'eslint-config/no-redundant-playwright': 'off',
    },
  },
  {
    files: ['**/test/**/*.ts'],
    rules: {
      'unicorn/better-dom-traversing': 'off',
      'unicorn/consistent-compound-words': 'off',
      'unicorn/no-error-property-assignment': 'off',
      'unicorn/no-global-object-property-assignment': 'off',
      'unicorn/no-this-outside-of-class': 'off',
    },
  },
])
