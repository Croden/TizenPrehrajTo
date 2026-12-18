const ts = require('typescript-eslint');
module.exports = [{
  files: ['src/**/*.ts'],
  languageOptions: { parser: ts.parser },
  rules: {
    'no-var': 'error',
    'prefer-const': 'error',
    'no-debugger': 'error',
    'no-unreachable': 'error',
    'no-constant-condition': 'error',
    'no-duplicate-imports': ['error', { allowSeparateTypeImports: true }],
    'no-restricted-globals': ['error', 'Proxy', 'IntersectionObserver', 'ResizeObserver', 'AbortController', 'structuredClone', 'queueMicrotask'],
    'no-restricted-properties': ['error',
      { object: 'Object', property: 'entries' }, { object: 'Object', property: 'values' },
      { object: 'Object', property: 'fromEntries' }, { object: 'Promise', property: 'allSettled' },
      { property: 'replaceAll' }, { property: 'includes' }, { property: 'flatMap' }, { property: 'flat' },
      { property: 'padStart' }, { property: 'at' }, { property: 'append' }, { property: 'replaceChildren' }],
  },
}];
