import js from '@eslint/js'
import vue from 'eslint-plugin-vue'
import ts from 'typescript-eslint'
import prettier from 'eslint-config-prettier'

export default [
  { ignores: ['dist/**', 'node_modules/**', 'tools/node_modules/**'] },
  js.configs.recommended,
  ...ts.configs.recommended,
  ...vue.configs['flat/recommended'],
  {
    files: ['**/*.vue'],
    rules: { 'no-undef': 'off' },
    languageOptions: { parserOptions: { parser: ts.parser } },
  },
  { rules: { '@typescript-eslint/no-explicit-any': 'error' } },
  prettier,
]
