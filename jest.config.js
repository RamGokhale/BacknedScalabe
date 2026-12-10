// Jest config: runs native ES Module tests (no Babel) from the tests/ folder.
export default {
  testEnvironment: "node",
  transform: {},
  testMatch: ["**/tests/**/*.test.js"],
  setupFiles: ["<rootDir>/tests/setupEnv.js"]
};
