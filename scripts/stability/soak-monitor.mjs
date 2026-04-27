import { appendFile, mkdir, writeFile } from 'node:fs/promises'
import { performance } from 'node:perf_hooks'

const args = parseArgs(process.argv.slice(2))

const API_URL = args.apiUrl || process.env.API_URL || 'http://localhost:8787'
const WEB_URL = args.webUrl || process.env.WEB_URL || 'http://localhost:3000'
const INTERVAL_SEC = Number(args.intervalSec || process.env.SOAK_INTERVAL_SEC || 300)
const HOURS = Number(args.hours || process.env.SOAK_HOURS || 24)
const OUT_DIR = args.outDir || process.env.SOAK_OUT_DIR || 'data/processed'
const TIMEOUT_MS = Number(args.timeoutMs || process.env.SOAK_TIMEOUT_MS || 10000)

const checks = [
  { name: 'api_health', url: `${API_URL}/health`, expect: [200] },
  { name: 'web_ping', url: `${WEB_URL}/api/ping`, expect: [200] },
  { name: 'api_articles', url: `${API_URL}/api/articles`, expect: [200] },
  { name: 'web_newsletters', url: `${WEB_URL}/api/newsletters`, expect: [200] }
]

async function main() {
  await mkdir(OUT_DIR, { recursive: true })
  const stamp = new Date().toISOString().replace(/[:.]/g, '-')
  const ndjsonPath = `${OUT_DIR}/stability-soak-${stamp}.ndjson`
  const summaryPath = `${OUT_DIR}/stability-soak-${stamp}.summary.json`

  const startedMs = Date.now()
  const endMs = startedMs + HOURS * 60 * 60 * 1000
  let rounds = 0
  const allRows = []

  while (Date.now() < endMs) {
    rounds += 1
    const at = new Date().toISOString()
    const rows = await Promise.all(checks.map((c) => runCheck(c)))
    const round = {
      at,
      round: rounds,
      ok: rows.every(r => r.ok),
      failed: rows.filter(r => !r.ok).length,
      checks: rows
    }
    allRows.push(round)
    await appendFile(ndjsonPath, JSON.stringify(round) + '\n', 'utf8')

    const nextDelay = INTERVAL_SEC * 1000
    const remainingMs = endMs - Date.now()
    if (remainingMs > 0) {
      await delay(Math.min(nextDelay, remainingMs))
    }
  }

  const summary = buildSummary({ rounds: allRows, ndjsonPath })
  await writeFile(summaryPath, JSON.stringify(summary, null, 2), 'utf8')

  console.log(JSON.stringify({
    ok: summary.failRounds === 0,
    summaryPath,
    ndjsonPath,
    rounds: summary.totalRounds,
    failRounds: summary.failRounds,
    worstP95Ms: summary.worstP95Ms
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

async function runCheck(check) {
  const controller = new AbortController()
  const timeout = setTimeout(() => controller.abort('timeout'), TIMEOUT_MS)
  const started = performance.now()
  try {
    const res = await fetch(check.url, { signal: controller.signal })
    const elapsedMs = Number((performance.now() - started).toFixed(2))
    const ok = check.expect.includes(res.status)
    return {
      name: check.name,
      ok,
      status: res.status,
      elapsedMs,
      error: ok ? null : `unexpected_status:${res.status}`
    }
  } catch (err) {
    const elapsedMs = Number((performance.now() - started).toFixed(2))
    return {
      name: check.name,
      ok: false,
      status: 0,
      elapsedMs,
      error: err?.name === 'AbortError' ? 'timeout' : String(err?.message || err)
    }
  } finally {
    clearTimeout(timeout)
  }
}

function buildSummary({ rounds, ndjsonPath }) {
  const totalRounds = rounds.length
  const failRounds = rounds.filter(r => !r.ok).length
  const caseLatencies = {}
  for (const round of rounds) {
    for (const c of round.checks) {
      if (!caseLatencies[c.name]) caseLatencies[c.name] = []
      caseLatencies[c.name].push(c.elapsedMs)
    }
  }

  const byCase = {}
  let worstP95Ms = 0
  for (const [name, values] of Object.entries(caseLatencies)) {
    const p95Ms = percentile(values, 95)
    byCase[name] = { p95Ms, maxMs: Number(Math.max(...values).toFixed(2)) }
    worstP95Ms = Math.max(worstP95Ms, p95Ms)
  }

  const sampleFailures = rounds
    .flatMap(r => r.checks.filter(c => !c.ok).map(c => ({ at: r.at, round: r.round, ...c })))
    .slice(0, 30)

  return {
    startedAt: rounds[0]?.at || null,
    finishedAt: rounds[rounds.length - 1]?.at || null,
    totalRounds,
    failRounds,
    byCase,
    worstP95Ms: Number(worstP95Ms.toFixed(2)),
    ndjsonPath,
    sampleFailures
  }
}

function percentile(values, p) {
  if (!values.length) return 0
  const sorted = [...values].sort((a, b) => a - b)
  const idx = Math.min(sorted.length - 1, Math.max(0, Math.ceil((p / 100) * sorted.length) - 1))
  return Number(sorted[idx].toFixed(2))
}

function delay(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

main().catch((err) => {
  console.error('soak-monitor failed:', err)
  process.exitCode = 1
})
