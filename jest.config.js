module.exports = {
  preset: "jest-expo",
  maxWorkers: 1,
  transformIgnorePatterns: [
    "node_modules/(?!((jest-)?react-native|@react-native(-community)?)|expo(nent)?|@expo(nent)?/.*|@expo-google-fonts/.*|react-navigation|@react-navigation/.*|@shopify/flash-list|drizzle-orm)",
  ],
  moduleNameMapper: {
    "^@/(.*)$": "<rootDir>/$1",
    "^test-renderer$": "react-test-renderer",
  },
  setupFiles: ["react-native-gesture-handler/jestSetup"],
  setupFilesAfterEnv: ["<rootDir>/jest.setup.js"],
  // Reanimated 4.7+/worklets 0.13+ need their resolver to swap native modules for web impls in Jest
  resolver: "react-native-reanimated/jest/resolver",
};
