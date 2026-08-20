module.exports = {
  preset: 'jest-expo',
  transformIgnorePatterns: [
    'node_modules/(?!((jest-)?react-native|@react-native(-community)?|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@sentry/react-native|native-base|react-native-svg|@supabase/.*))',
  ],
  setupFilesAfterEnv: ['<rootDir>/jest.setup.js'],
  // Jen soubory *.test.ts(x) / __tests__ — ať lib/spec.ts (doména) není bráno jako test.
  testMatch: ['**/__tests__/**/*.test.[jt]s?(x)', '**/*.test.[jt]s?(x)'],
  // supabase/functions běží na Deno (jsr:/npm: importy, Deno.*) — testuje se `deno test`.
  testPathIgnorePatterns: ['/node_modules/', '/supabase/'],
};
