// google/Code.gs running on a sheet that only exists in memory
import { readFileSync } from 'node:fs'
import vm from 'node:vm'
import { createHash, createHmac, randomUUID } from 'node:crypto'

export function fakeSheet() {
  const props = new Map()
  const log = []
  let grid = null
  const sheet = {
    getMaxRows: () => 1000, setFrozenRows() {}, getLastRow: () => grid.length,
    deleteRow: (n) => grid.splice(n - 1, 1),
    getRange: (row, col, rows, cols) => ({
      getValues: () => grid.slice(row - 1, row - 1 + rows).map((r) => r.slice(col - 1, col - 1 + cols)),
      setValues(v) { v.forEach((r, i) => { grid[row - 1 + i] = r.map((c) => String(c).replace(/^'/, '')) }); return this },
      setFontWeight() { return this }, setNumberFormat() { return this },
    }),
  }
  const world = {
    console: { log: (t) => log.push(t), error() {} },
    SpreadsheetApp: { flush() {}, getActiveSpreadsheet: () => ({ getSheetByName: () => (grid ? sheet : null), insertSheet: () => { grid = []; return sheet } }) },
    PropertiesService: { getScriptProperties: () => ({ getProperty: (k) => props.get(k) ?? null, setProperty: (k, v) => props.set(k, v), deleteProperty: (k) => props.delete(k) }) },
    LockService: { getScriptLock: () => ({ waitLock() {}, releaseLock() {} }) },
    Utilities: { computeHmacSha256Signature: (v, k) => [...new Int8Array(createHmac('sha256', k).update(v).digest())], DigestAlgorithm: {}, getUuid: randomUUID, computeDigest: (_, t) => [...new Int8Array(createHash('sha256').update(t).digest())] },
    ContentService: { MimeType: {}, createTextOutput: (text) => ({ text, setMimeType() { return this } }) },
  }
  vm.createContext(world)
  vm.runInContext(readFileSync(new URL('../google/Code.gs', import.meta.url), 'utf8'), world)
  const raw = (body) => JSON.parse(world.doPost({ postData: { contents: JSON.stringify(body) } }).text)
  return { raw, setup: () => { log.length = 0; world.setup(); return log[0] }, props, rows: () => grid.slice(1) }
}
