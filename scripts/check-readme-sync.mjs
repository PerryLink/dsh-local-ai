#!/usr/bin/env node
// 11-language README sync gate (v2.1): README.md (zh) is the source of truth.
// All 11 READMEs must carry the same number of `## ` sections, the install
// command, and the same configuration-table keys in order.
import { readFileSync, existsSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const root = path.dirname(path.dirname(fileURLToPath(import.meta.url)))
const LANGUAGES = [
  ['README.md', 'zh'],
  ['README-en.md', 'en'],
  ['README-zh-TW.md', 'zh-TW'],
  ['README-ja.md', 'ja'],
  ['README-ko.md', 'ko'],
  ['README-hi.md', 'hi'],
  ['README-es.md', 'es'],
  ['README-pt.md', 'pt'],
  ['README-fr.md', 'fr'],
  ['README-de.md', 'de'],
  ['README-ru.md', 'ru'],
]

const INSTALL_CMD = 'dsh plugin --profile <name> add dsh-local-ai'

const headingsOf = (text) => text.split(/\r?\n/u)
  .map(line => /^##\s+(.+)$/u.exec(line)?.[1]?.trim())
  .filter((heading) => heading !== undefined)

const CONFIG_HEADING = /^##\s+(?:Configuration|配置|設定|構成|설정|Configuración|Configuração|कॉन्फ़िगरेशन|Konfiguration|Конфигурация)\s*$/u
const CONFIG_HEADERS = new Set(['Key', '键', '鍵', 'キー', '키', 'Clave', 'Chave', 'कुंजी', 'Clé', 'Schlüssel', 'Ключ'])

const configKeysOf = (text) => {
  const lines = text.split(/\r?\n/u)
  const start = lines.findIndex(line => CONFIG_HEADING.test(line))
  if (start === -1) return []
  const end = lines.findIndex((line, index) => index > start && line.startsWith('## '))
  const section = lines.slice(start, end === -1 ? undefined : end)
  const keys = []
  for (const line of section) {
    if (!line.startsWith('|')) continue
    const cells = line.split('|').map(cell => cell.trim())
    if (cells.length < 2) continue
    const key = cells[1]
    if (key === '' || CONFIG_HEADERS.has(key)) continue
    if (/^-+$/u.test(key)) continue
    keys.push(key)
  }
  return keys
}

const failures = []
const reference = LANGUAGES[0]
if (reference === undefined) process.exit(1)
const refPath = path.join(root, reference[0])
if (!existsSync(refPath)) {
  console.error(`${reference[0]} is missing`)
  process.exit(1)
}
const refText = readFileSync(refPath, 'utf8')
const refHeadings = headingsOf(refText)
const refKeys = configKeysOf(refText)

for (const [file, label] of LANGUAGES) {
  const filePath = path.join(root, file)
  if (!existsSync(filePath)) {
    failures.push(`${file}: missing (${label})`)
    continue
  }
  const text = readFileSync(filePath, 'utf8')
  if (!text.includes(INSTALL_CMD)) {
    failures.push(`${file}: missing install command "${INSTALL_CMD}"`)
  }
  const headings = headingsOf(text)
  if (headings.length !== refHeadings.length) {
    failures.push(`${file}: ${headings.length} headings, expected ${refHeadings.length}`)
    continue
  }
  const keys = configKeysOf(text)
  if (keys.length !== refKeys.length) {
    failures.push(`${file}: ${keys.length} config keys, expected ${refKeys.length}`)
    continue
  }
  for (let index = 0; index < refKeys.length; index++) {
    if (keys[index] !== refKeys[index]) {
      failures.push(`${file}: config key ${index + 1} is ${JSON.stringify(keys[index])}, expected ${JSON.stringify(refKeys[index])}`)
    }
  }
}

if (failures.length > 0) {
  console.error('readme-sync failed:')
  for (const failure of failures) console.error(`  - ${failure}`)
  process.exit(1)
}
console.log(`readme-sync: all ${LANGUAGES.length} READMEs share ${refHeadings.length} sections, install command, and ${refKeys.length} config keys`)
