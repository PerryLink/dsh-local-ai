/**
 * README version-line machinery: the banners and the two localized
 * current-version sentences are generated from package.json + CHANGELOG.md,
 * and a stale or missing line must fail rather than pass silently.
 * @module dsh-local-ai/test/readme-version.spec
 */

import { resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

const repositoryRoot = resolve(fileURLToPath(new URL('.', import.meta.url)), '..')
// The URL is built by the platform (a valid file URL on Windows too) and the
// vite-ignore marker keeps the transform out of the dynamic import: letting
// Vite rewrite a file URL produced "Invalid or unexpected token" under the
// Windows + v8-coverage matrix.
const readmeVersion = await import(
  /* @vite-ignore */ new URL('../scripts/readme-version.mjs', import.meta.url).href
) as {
  README_FILES: string[]
  readPackageVersion: () => string
  readReleaseDate: (version: string) => string | undefined
  readmeVersionFailures: (file: string, text: string, version: string, date: string) => string[]
  stampReadmeText: (text: string, version: string, date: string) => string
}

const version = readmeVersion.readPackageVersion()
const date = readmeVersion.readReleaseDate(version)

describe('README version helpers', () => {
  it('finds the dated CHANGELOG section for the package version', () => {
    expect(date).toMatch(/^\d{4}-\d{2}-\d{2}$/u)
    expect(readmeVersion.readReleaseDate('0.0.0-not-released')).toBeUndefined()
  })

  it('stamps the npm banner and the localized current-version sentence', () => {
    const banner = '> npm package: dsh-local-ai@0.0.1 (released 2000-01-01).\n\n'
    expect(readmeVersion.stampReadmeText(`${banner}Current version \`0.0.1\`.\n`, version, date!))
      .toBe(`> npm package: dsh-local-ai@${version} (released ${date}).\n\nCurrent version \`${version}\`.\n`)
    expect(readmeVersion.stampReadmeText(`${banner}当前版本 \`0.0.1\`。\n`, version, date!))
      .toBe(`> npm package: dsh-local-ai@${version} (released ${date}).\n\n当前版本 \`${version}\`。\n`)
  })

  it('reports a stale version, a stale date, and a missing banner', () => {
    const stale = '> npm package: dsh-local-ai@0.0.1 (released 2000-01-01).\n\nCurrent version `0.0.1`.\n'
    const failures = readmeVersion.readmeVersionFailures('README.md', stale, version, date!)
    expect(failures.some(failure => failure.includes('npm banner version'))).toBe(true)
    expect(failures.some(failure => failure.includes('npm banner date'))).toBe(true)
    expect(failures.some(failure => failure.includes('current-version line'))).toBe(true)
    expect(readmeVersion.readmeVersionFailures('README.md', '# no version here\n', version, date!)).toHaveLength(2)
  })

  it('keeps every repository README in sync with package.json + CHANGELOG.md', async () => {
    const { readFileSync } = await import('node:fs')
    for (const file of readmeVersion.README_FILES) {
      const text = readFileSync(resolve(repositoryRoot, file), 'utf8')
      expect(readmeVersion.readmeVersionFailures(file, text, version, date!), file).toEqual([])
    }
  })
})
