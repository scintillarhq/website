import { join, resolve } from 'node:path'

// Resolve from this file so npm --prefix and the isolated clean build agree.
export function reportPaths(root = resolve(import.meta.dirname, '../../../docs/reports')) {
  const tests = join(root, 'tests', 'inquiry-api')
  return {
    tests,
    // Playwright clears outputDir at startup. Keep sibling reports out of it.
    playwright: join(tests, 'playwright'),
    screenshots: join(root, 'screenshots', 'inquiry-api'),
    benchmarks: join(root, 'benchmarks', 'inquiry-api'),
  }
}

export const reports = reportPaths()
