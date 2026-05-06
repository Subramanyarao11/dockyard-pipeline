import { setTimeout as delay } from 'node:timers/promises'

const BASE = process.env.SMOKE_CADDY_URL ?? 'http://localhost'

async function waitForOk(url, { timeoutMs = 60000 } = {}) {
  const start = Date.now()
  // eslint-disable-next-line no-constant-condition
  while (true) {
    try {
      const r = await fetch(url)
      if (r.ok) return
    } catch {
      // ignore
    }
    if (Date.now() - start > timeoutMs) throw new Error(`Timed out waiting for ${url}`)
    await delay(1000)
  }
}

async function readFirstSseEvent(url, { timeoutMs = 20000 } = {}) {
  const controller = new AbortController()
  const t = setTimeout(() => controller.abort(), timeoutMs)
  try {
    const r = await fetch(url, { signal: controller.signal, headers: { Accept: 'text/event-stream' } })
    if (!r.ok) throw new Error(`SSE HTTP ${r.status}`)
    if (!r.body) throw new Error('SSE body missing')

    const reader = r.body.getReader()
    const decoder = new TextDecoder()
    let buf = ''

    while (true) {
      const { value, done } = await reader.read()
      if (done) throw new Error('SSE stream ended before any event')
      buf += decoder.decode(value, { stream: true })
      const lines = buf.split('\n')
      buf = lines.pop() ?? ''
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          return JSON.parse(line.slice('data: '.length))
        }
      }
    }
  } finally {
    clearTimeout(t)
  }
}

async function main() {
  console.log(`[smoke:caddy] waiting for ${BASE}/deployments`)
  await waitForOk(`${BASE}/deployments`)
  console.log('[smoke:caddy] caddy->api up')

  const list = await fetch(`${BASE}/deployments`).then((r) => r.json())
  if (!Array.isArray(list)) throw new Error('Expected deployments list array')
  console.log('[smoke:caddy] list ok')

  const created = await fetch(`${BASE}/deployments`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ sourceType: 'git', gitUrl: 'https://github.com/octocat/Hello-World' }),
  }).then(async (r) => {
    const txt = await r.text()
    if (!r.ok) throw new Error(`Create failed ${r.status}: ${txt}`)
    return JSON.parse(txt)
  })

  if (!created?.id) throw new Error('Expected create response with id')
  console.log(`[smoke:caddy] created ${created.id}`)

  const evt = await readFirstSseEvent(`${BASE}/deployments/${created.id}/logs`)
  if (!evt?.deploymentId) throw new Error('Expected SSE LogEvent')
  console.log('[smoke:caddy] sse ok')

  const del = await fetch(`${BASE}/deployments/${created.id}`, { method: 'DELETE' })
  if (!del.ok) throw new Error(`Delete failed ${del.status}`)
  console.log('[smoke:caddy] delete ok')
}

main().catch((err) => {
  console.error('[smoke:caddy] failed:', err)
  process.exit(1)
})

