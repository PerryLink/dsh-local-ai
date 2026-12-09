#!/usr/bin/env node
// Stamp every README version line from package.json + CHANGELOG.md.
// `--check` reports drift without writing (check-readme-sync runs the same
// validation in CI; this mode is handy locally).
import { readFileSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import {
  README_FILES,
  readPackageVersion,
  readReleaseDate,
  readmeVersionFailures,
  root,
  stampReadmeText,
} from './readme-version.mjs'

const check = process.argv.includes('--check')
const version = readPackageVersion()
const date = readReleaseDate(version)
if (date === undefined) {
  console.error(`CHANGELOG.md has no "## [${version}] - YYYY-MM-DD" section; cannot stamp README version lines`)
  process.exit(1)
}

let changed = 0
const failures = []
for (const file of README_FILES) {
  const filePath = path.join(root, file)
  const before = readFileSync(filePath, 'utf8')
  const after = stampReadmeText(before, version, date)
  // In check mode validate the file as it exists; in write mode validate the
  // stamped result before touching disk.
  failures.push(...readmeVersionFailures(file, check ? before : after, version, date))
  if (after !== before) {
    changed += 1
    if (!check) writeFileSync(filePath, after)
  }
}

if (failures.length > 0) {
  console.error('README version sync failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}

const summary = `${README_FILES.length} README version line(s) ${check ? 'checked' : changed === 0 ? 'already current' : `updated in ${changed} file(s)`} (${version}, ${date})`
console.log(`readme-version: ${summary}`)
