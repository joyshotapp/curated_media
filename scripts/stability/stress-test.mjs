import { writeFile, mkdir } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'
import { randomUUID } from 'node:crypto'

const args = parseArgs(process.argv.slice(2))

const API_URL = args.apiUrl || process.env.API_URL || 'http://localhost:8787'
const WEB_URL = args.webUrl || process.env.WEB_URL || 'http://localhost:3000'
const CONCURRENCY = Number(args.concurrency || process.env.STRESS_CONCURRENCY || 8)
const TOTAL = Number(args.total || process.env.STRESS_TOTAL || 160)
const TIMEOUT_MS = Number(args.timeoutMs || process.env.STRESS_TIMEOUT_MS || 8000)
const PROFILE_USER_ID = args.userId || process.env.STRESS_USER_ID || randomUUID()
const OUT_DIR = args.outDir || process.env.STRESS_OUT_DIR || 'data/processed'

const cases = [
  { name: 'api_health', method: 'GET', url: `${API_URL}/health`, expect: [200] },
  { name: 'web_ping', method: 'GET', url: `${WEB_URL}/api/ping`, expect: [200] },
  { name: 'api_articles', method: 'GET', url: `${API_URL}/api/articles`, expect: [200] },
  { name: 'web_newsletters', method: 'GET', url: `${WEB_URL}/api/newsletters`, expect: [200] },
  { name: 'api_profile', method: 'GET', url: `${API_URL}/api/profile/${PROFILE_USER_ID}`, expect: [200] },
  { name: 'api_not_found', method: 'GET', url: `${API_URL}/api/nonexistent-endpoint`, expect: [404] }
]

async function main() {
  const startedAt = new Date().toISOString()
  const queue = buildQueue(TOTAL, cases)
  const workers = Array.from({ length: Math.max(1, CONCURRENCY) }, () => worker(queue))
  const nestedResults = await Promise.all(workers)
  const results = nestedResults.flat()

  const summary = buildSummary({ startedAt, results })
  await mkdir(OUT_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const outPath = `${OUT_DIR}/stability-stress-${stamp}.json`
  await writeFile(outPath, JSON.stringify(summary, null, 2), 'utf8')

  console.log(JSON.stringify({
    ok: summary.passRate >= 0.99,
    outPath,
    passRate: summary.passRate,
    total: summary.total,
    failed: summary.failed,
    p95Ms: summary.p95Ms,
    byCase: summary.byCase
  }, null, 2))
}

function parseArgs(argv) {
  const out = {}
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i]
    const v = argv[i + 1]
    if (!k.startsWith('--')) continue
    out[k.slice(2)] = v
    i++
  }
  return out
}

function buildQueue(total, testCases) {
  const q = []
  for (let i = 0; i < total; i++) {
    q.push(testCases[i % testCases.length])
  }
  return q
}

async function worker(queue) {
  const rows = []
  while (queue.length) {
    const testCase = queue.shift()
    if (!testCase) break
    rows.push(await runCase(testCase))
  }
  return rows
}

async function runCase(testCase) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort('timeout'), TIMEOUT_MS)
  const started = performance.now()
  try {
    const res = await fetch(testCase.url, {
      method: testCase.method,
      signal: controller.signal,
      headers: { 'Content-Type': 'application/json' }
    })
    const elapsedMs = Number((performance.now() - started).toFixed(2))
    const ok = testCase.expect.includes(res.status)
    return {
      case: testCase.name,
      status: res.status,
      ok,
      elapsedMs,
      error: ok ? null : `unexpected_status:${res.status}`
    }
  } catch (err) {
    const elapsedMs = Number((performance.now() - started).toFixed(2))
    return {
      case: testCase.name,
      status: 0,
      ok: false,
      elapsedMs,
      error: err?.name === 'AbortError' ? 'timeout' : String(err?.message || err)
    }
  } finally {
    clearTimeout(timeout)
  }
}

function buildSummary({ startedAt, results }) {
  const total = results.length
  const failedRows = results.filter(r => !r.ok)
  const passRate = total === 0 ? 0 : Number(((total - failedRows.length) / total).toFixed(4))
  const p95Ms = percentile(results.map(r => r.elapsedMs), 95)

  const byCase = {}
  for (const row of results) {
    if (!byCase[row.case]) byCase[row.case] = { total: 0, failed: 0, p95Ms: 0 }
    byCase[row.case].total += 1
    if (!row.ok) byCase[row.case].failed += 1
  }
  for (const c of Object.keys(byCase)) {
    byCase[c].p95Ms = percentile(results.filter(r => r.case === c).map(r => r.elapsedMs), 95)
  }

  return {
    startedAt,
    finishedAt: new Date().toISOString(),
    total,
    failed: failedRows.length,
    passRate,
    p95Ms,
    byCase,
    sampleErrors: failedRows.slice(0, 20)
  }
}

function percentile(values, p) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Number(sorted[idx].toFixed(2))
}

main().catch((err) => {
  console.error('stress-test failed:', err)
  process.exitCode = 1
})
