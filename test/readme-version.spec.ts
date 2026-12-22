/**
 * README version-line machinery: the banners and the two localized
 * current-version sentences are generated from package.json + CHANGELOG.md,
 * and a stale or missing line must fail rather than pass silently.
 * @module dsh-local-ai/test/readme-version.spec
 */

import { readFileSync } from 'node:fs'
import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'
import {
  README_FILES,
  readPackageVersion,
  readReleaseDate,
  readmeVersionFailures,
  stampReadmeText,
} from '../scripts/readme-version.mjs'

const repositoryRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
const version = readPackageVersion()
const date = readReleaseDate(version)

describe('README version helpers', () => {
  it('finds the dated CHANGELOG section for the package version', () => {
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
    expect(readReleaseDate('0.0.0-not-released')).toBeUndefined()
  })

  it('stamps the npm banner and the localized current-version sentence', () => {
    const banner = '> npm package: dsh-local-ai@0.0.1 (released 2000-01-01).\n\n'
    expect(stampReadmeText(`${banner}Current version \`0.0.1\`.\n`, version, date!))
      .toBe(`> npm package: dsh-local-ai@${version} (released ${date}).\n\nCurrent version \`${version}\`.\n`)
    expect(stampReadmeText(`${banner}当前版本 \`0.0.1\`。\n`, version, date!))
      .toBe(`> npm package: dsh-local-ai@${version} (released ${date}).\n\n当前版本 \`${version}\`。\n`)
  })

  it('reports a stale version, a stale date, and a missing banner', () => {
    const stale = '> npm package: dsh-local-ai@0.0.1 (released 2000-01-01).\n\nCurrent version `0.0.1`.\n'
    const failures = readmeVersionFailures('README.md', stale, version, date!)
    expect(failures.some(failure => failure.includes('npm banner version'))).toBe(true)
    expect(failures.some(failure => failure.includes('npm banner date'))).toBe(true)
    expect(failures.some(failure => failure.includes('current-version line'))).toBe(true)
    // All localized READMEs are v2.1 and no longer require handwritten banners.
    expect(readmeVersionFailures('README-es.md', '# no version here\n', version, date!)).toEqual([])
    // v2.1 bilingual READMEs intentionally carry no handwritten version lines.
    expect(readmeVersionFailures('README.md', '# no version here\n', version, date!)).toEqual([])
    expect(readmeVersionFailures('README-en.md', '# no version here\n', version, date!)).toEqual([])
    // A version line that is present in a v2 README must still be current.
    const staleV2 = '当前版本 `0.0.1`。\n'
    expect(readmeVersionFailures('README.md', staleV2, version, date!).some(failure => failure.includes('current-version line'))).toBe(true)
  })

  it('keeps every repository README in sync with package.json + CHANGELOG.md', () => {
    for (const file of README_FILES) {
      const text = readFileSync(resolve(repositoryRoot, file), 'utf8')
      expect(readmeVersionFailures(file, text, version, date!), file).toEqual([])
    }
  })
})
