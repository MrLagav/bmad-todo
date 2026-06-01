import type { Config } from 'jest'

const config: Config = {
  preset: 'ts-jest',
  testEnvironment: 'jsdom',
  setupFilesAfterEnv: ['<rootDir>/src/test/setup.ts'],
  moduleNameMapper: {
    '\\.(css|less|scss|sass)$': 'identity-obj-proxy',
  },
  transform: {
    '^.+\\.tsx?$': [
      'ts-jest',
      {
        tsconfig: {
          jsx: 'react-jsx',
          verbatimModuleSyntax: false,
          esModuleInterop: true,
          // Explicit types: vite/client provides the `*.css` ambient module
          // declaration; jest/node restore globals lost by setting `types`.
          types: ['vite/client', 'jest', 'node', '@testing-library/jest-dom'],
        },
      },
    ],
  },
  testMatch: ['**/*.test.tsx', '**/*.test.ts'],
  collectCoverageFrom: [
    'src/**/*.{ts,tsx}',
    '!src/**/*.test.{ts,tsx}',
    '!src/test/**',
    '!src/main.tsx',
    '!src/vite-env.d.ts',
    '!src/api/client.ts',   // uses import.meta.env (browser-only); covered by E2E
    '!src/api/todos.ts',    // thin wrapper over apiClient; covered by E2E
    '!src/**/index.ts',     // re-export barrels; no logic to cover
    '!src/App.tsx',         // composition root; covered by E2E
    '!src/types/**',        // TypeScript interfaces; no runtime logic
  ],
  coverageThreshold: {
    global: {
      lines: 80,
      functions: 80,
      branches: 80,
    },
  },
}

export default config
