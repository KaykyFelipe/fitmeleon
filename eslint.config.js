// https://docs.expo.dev/guides/using-eslint/
const { defineConfig } = require('eslint/config');
const expoConfig = require('eslint-config-expo/flat');

module.exports = defineConfig([
  expoConfig,
  {
    ignores: ['dist/*', 'ferramentas/alimentos/desenhos/*'],
  },
  {
    files: ['src/**/*.tsx'],
    ignores: ['src/components/pressable*.tsx'],
    rules: {
      'no-restricted-imports': ['error', { paths: [{ name: 'react-native', importNames: ['Pressable'], message: 'Use o de @/components/pressable: no Android, o do React Native perde toques depois de uma animação.' }] }],
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/**/*.test.ts'],
    rules: {
      'no-restricted-properties': [
        'error',
        ...['toLocaleString', 'toLocaleDateString', 'toLocaleTimeString', 'localeCompare'].map((property) => ({
          property,
          message: 'Use src/lib/format: no Android, cada chamada desta monta um formatador do sistema e trava a tela.',
        })),
      ],
    },
  },
]);
