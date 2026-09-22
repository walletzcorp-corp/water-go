/** @type {import('jest').Config} */
module.exports = {
  moduleFileExtensions: ["js", "json", "ts"],
  rootDir: ".",
  testRegex: ".e2e-spec\\.ts$",
  transform: {
    "^.+\\.(t|j)s$": ["ts-jest", { tsconfig: "<rootDir>/../tsconfig.json" }],
  },
  moduleNameMapper: {
    "^@watergo/contracts$": "<rootDir>/../../../packages/contracts/src",
    "^@watergo/config$": "<rootDir>/../../../packages/config/src",
  },
  testEnvironment: "node",
  testTimeout: 60000,
  forceExit: true,
};
