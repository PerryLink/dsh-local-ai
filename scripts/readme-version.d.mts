export const root: string
export const README_FILES: string[]
export const CURRENT_VERSION_FILES: Set<string>
export const NPM_BANNER: RegExp
export const CURRENT_VERSION: RegExp
export function readPackageVersion(): string
export function readReleaseDate(version: string): string | undefined
export function readmeVersionFailures(file: string, text: string, version: string, date: string): string[]
export function stampReadmeText(text: string, version: string, date: string): string
