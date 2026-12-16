import fs from 'node:fs'
import path from 'node:path'
import { spawnSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')

// Legacy monolithic runner first, then every satellite *.test.ts in the
// repository root (sorted), so newly added test files are picked up
// automatically without editing this script or package.json.
const satelliteTests = fs
  .readdirSync(root)
  .filter((name) => name.endsWith('.test.ts'))
  .sort()

const testFiles = ['test-runner.ts', ...satelliteTests]

const failedFiles = []

for (const file of testFiles) {
  console.log(`\n=== ${file} ===`)
  const result = spawnSync(process.execPath, [path.join(root, file)], {
    cwd: root,
    stdio: 'inherit',
    shell: false
  })
  if (result.error) {
    console.error(`[run-tests] Failed to start ${file}: ${result.error.message}`)
    failedFiles.push(file)
  } else if (result.status !== 0) {
    console.error(`[run-tests] ${file} exited with status ${result.status}`)
    failedFiles.push(file)
  }
}

if (failedFiles.length > 0) {
  console.error(`\n[run-tests] ${failedFiles.length} test file(s) failed: ${failedFiles.join(', ')}`)
  process.exit(1)
}

console.log(`\n[run-tests] All ${testFiles.length} test file(s) passed.`)
