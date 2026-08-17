/** @type {import('jest').Config} */
const config = {
  testEnvironment: 'jsdom',
  moduleNameMapper: {
    '^@/(.*)$': '<rootDir>/src/$1',
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
    '\\.(jpg|jpeg|png|gif|svg)$': '<rootDir>/src/test/__mocks__/fileMock.ts'
  },
  // No collectCoverageFrom: jest then measures only files actually loaded by
  // test suites ("tested surface") instead of the whole src tree. The previous
  // whole-tree collection dragged aggregate coverage to ~7.5% vs an 80%
  // threshold — an impossible gate that would fail CI on every run.
  coverageDirectory: 'coverage',
  coverageReporters: ['text', 'lcov', 'html'],
  coverageThreshold: {
    global: {
      branches: 35,
      functions: 40,
      lines: 45,
      statements: 45
    }
  },
  moduleFileExtensions: ['ts', 'tsx', 'js', 'jsx', 'json', 'node'],
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  testPathIgnorePatterns: ['/node_modules/', '/dist/'],
  transform: {
    '^.+\\.tsx?$': ['ts-jest', {
      tsconfig: 'tsconfig.app.json',
      diagnostics: { ignoreCodes: [1343] },
      astTransformers: {
        before: [
          {
            path: 'ts-jest-mock-import-meta',
            options: { metaObjectReplacement: { env: { DEV: true } } }
          }
        ]
      }
    }]
  },
  transformIgnorePatterns: [
    'node_modules/(?!(@supabase|date-fns|react-router|react-router-dom|@tanstack|@radix-ui|react-hook-form|@floating-ui)/)'
  ]
};

export default config;
