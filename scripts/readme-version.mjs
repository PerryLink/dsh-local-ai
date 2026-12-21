/**
 * Shared helpers for the README version lines. The package version is the
 * single source of truth: every README repeats it in the npm banner, and the
 * Chinese/English intros repeat it once more. The release date comes from the
 * matching CHANGELOG heading so the banner cannot drift either.
 *
 * Keep every parser strict: a reworded line must fail the gate instead of
 * being silently skipped (the 0.2.28 release stamped the wrong text into five
 * READMEs because a loose replacement matched unrelated lines).
 * @module dsh-local-ai/scripts/readme-version
 */

import { readFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

/** Repository root. */
export const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))

/** Every localized README whose version lines are managed by this module. */
export const README_FILES = ['README.md', 'README-en.md', 'README-es.md', 'README-pt.md', 'README-hi.md']

/**
 * v2.1 bilingual READMEs intentionally omit handwritten version lines: the
 * package.json, npm badge and CHANGELOG carry version metadata. Version lines
 * that do still exist there are validated, but their absence is not a failure.
 * The legacy es/pt/hi translations keep their npm banners until archived.
 */
export const V2_README_FILES = new Set(['README.md', 'README-en.md'])

/** Files that carry a localized "current version" sentence when one is present. */
export const CURRENT_VERSION_FILES = new Set(['README.md', 'README-en.md'])

/** `> npm package: dsh-local-ai@<version> (released <YYYY-MM-DD>).` */
export const NPM_BANNER = /^(> npm package: dsh-local-ai@)(\d+\.\d+\.\d+)( \(released )(\d{4}-\d{2}-\d{2})(\)\.)$/mu

/** `当前版本 \`<version>\`。` or `Current version \`<version>\`.` */
export const CURRENT_VERSION = /^((?:当前版本|Current version) `)(\d+\.\d+\.\d+)(`[.。])$/mu

/**
 * Read the package version.
 * @returns the `version` field of package.json.
 */
export function readPackageVersion() {
  const pkg = JSON.parse(readFileSync(path.join(root, 'package.json'), 'utf8'))
  return pkg.version
}

/**
 * Find the release date of one version in CHANGELOG.md.
 * @param version - exact package version.
 * @returns `YYYY-MM-DD`, or `undefined` when the CHANGELOG has no dated section.
 */
export function readReleaseDate(version) {
  const changelog = readFileSync(path.join(root, 'CHANGELOG.md'), 'utf8')
  const escaped = version.replace(/[.*+?^${}()|[\]\\]/gu, '\\$&')
  const match = new RegExp(`^## \\[${escaped}\\] - (\\d{4}-\\d{2}-\\d{2})$`, 'mu').exec(changelog)
  return match?.[1]
}

/**
 * Check every version line in one README against the package version/date.
 * @param file - README filename, for messages.
 * @param text - README contents.
 * @param version - expected package version.
 * @param date - expected release date.
 * @returns human-readable mismatches (empty when the file is consistent).
 */
export function readmeVersionFailures(file, text, version, date) {
  const failures = []
  const v2 = V2_README_FILES.has(file)
  const banner = NPM_BANNER.exec(text)
  if (banner === null) {
    if (!v2) failures.push(`${file}: missing "> npm package: dsh-local-ai@<version> (released <date>)." banner`)
  } else {
    if (banner[2] !== version) failures.push(`${file}: npm banner version is ${banner[2]}, expected ${version} from package.json`)
    if (banner[4] !== date) failures.push(`${file}: npm banner date is ${banner[4]}, expected ${date} from CHANGELOG.md`)
  }

  const current = CURRENT_VERSION.exec(text)
  if (current === null) {
    if (!v2 && CURRENT_VERSION_FILES.has(file)) failures.push(`${file}: missing the localized current-version line`)
  } else if (current[2] !== version) {
    failures.push(`${file}: current-version line is ${current[2]}, expected ${version} from package.json`)
  }
  return failures
}

/**
 * Rewrite the version/date inside the recognized README lines. Lines that do
 * not exist are left untouched; callers verify with {@link readmeVersionFailures}.
 * @param text - README contents.
 * @param version - package version.
 * @param date - release date.
 * @returns the stamped contents.
 */
export function stampReadmeText(text, version, date) {
  const stamped = text
    .replace(NPM_BANNER, (_match, prefix, _oldVersion, middle, _oldDate, suffix) => `${prefix}${version}${middle}${date}${suffix}`)
    .replace(CURRENT_VERSION, (_match, prefix, _oldVersion, suffix) => `${prefix}${version}${suffix}`)
  return stamped
}
