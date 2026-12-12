// ESLint setup. The security rules at the bottom enforce the rules in CLAUDE.md:
// no HTML-string APIs, no eval, no new Function, no string timers.
import js from '@eslint/js';
import tseslint from 'typescript-eslint';
import globals from 'globals';
import prettier from 'eslint-config-prettier';

const htmlStringMessage = 'Build DOM with createElement and textContent instead.';

export default tseslint.config(
  { ignores: ['dist', 'node_modules'] },

  js.configs.recommended,
  ...tseslint.configs.recommendedTypeChecked,

  {
    languageOptions: {
      globals: globals.browser,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    rules: {
      // Code execution from strings.
      'no-eval': 'error',
      'no-new-func': 'error',
      'no-implied-eval': 'off',
      '@typescript-eslint/no-implied-eval': 'error',

      // HTML-string APIs, written as obj.prop.
      'no-restricted-properties': [
        'error',
        { property: 'innerHTML', message: htmlStringMessage },
        { property: 'outerHTML', message: htmlStringMessage },
        { property: 'insertAdjacentHTML', message: htmlStringMessage },
        { property: 'createContextualFragment', message: htmlStringMessage },
        { object: 'document', property: 'write', message: htmlStringMessage },
        { object: 'document', property: 'writeln', message: htmlStringMessage },
      ],

      // The same APIs written as obj["prop"], which the rule above misses.
      'no-restricted-syntax': [
        'error',
        {
          selector:
            'MemberExpression[computed=true] > Literal[value=/^(innerHTML|outerHTML|insertAdjacentHTML|createContextualFragment|write|writeln)$/]',
          message: htmlStringMessage,
        },
        {
          selector: "CallExpression[callee.name='Function']",
          message: 'Do not build functions from strings.',
        },
      ],
    },
  },

  // Plain JS config files are not part of the TypeScript project,
  // so skip the type-aware rules for them.
  {
    files: ['**/*.js'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // Turn off formatting rules that Prettier handles.
  prettier,
);
