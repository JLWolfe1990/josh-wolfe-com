const assert = require('node:assert/strict')
const fs = require('node:fs')
const path = require('node:path')
const test = require('node:test')
const vm = require('node:vm')

const workerPath = path.resolve(__dirname, '..', 'worker.js')
const source = fs.readFileSync(workerPath, 'utf8')

function loadWorker(assetFetchImpl) {
  const context = {
    console,
    Date,
    fetch: async () => {
      throw new Error('unexpected outbound fetch in test')
    },
    Map,
    Request,
    Response,
    URL,
  }

  // worker.js is an ES module; expose the default export as a global so vm can run it.
  const script = source.replace(/^export default /m, 'globalThis.__workerDefault = ')
  vm.runInNewContext(
    `${script}\n;globalThis.__workerTest = { DEPLOY_VERSION, injectRouteMeta, routeMeta };`,
    context,
    { filename: workerPath },
  )

  const env = { ASSETS: { fetch: request => assetFetchImpl(request.url) } }
  return {
    ...context.__workerTest,
    handleRequest: request => context.__workerDefault.fetch(request, env),
  }
}

const baseHtml = `<!doctype html><html><head>
  <title>Josh Wolfe | AI-Native Lead Engineer</title>
  <link rel="canonical" href="https://www.josh-wolfe.com" />
  <meta name="description" content="default description" />
  <meta property="og:title" content="Josh Wolfe | AI-Native Lead Engineer" />
</head><body><div id="root"></div></body></html>`

test('injects article metadata for the AI agent infrastructure route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/ai-agent-infrastructure-vibe-coding')

  assert.match(html, /<title>The AI Agent Infrastructure Layer Behind Vibe Coding \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/ai-agent-infrastructure-vibe-coding"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-21T00:00:00\.000Z"/)
  assert.match(html, /property="og:image" content="https:\/\/www\.josh-wolfe\.com\/blog\/ai-agent-infrastructure-vibe-coding\/hero-meaningful\.svg"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('serves prebuilt blog route HTML without stripping its hero preload', async () => {
  const routeHtml = baseHtml.replace(
    '</head>',
    '<link rel="preload" as="image" href="/blog/new-post/hero.webp" fetchpriority="high" /></head>',
  )
  let requestedUrl
  const worker = loadWorker(async url => {
    requestedUrl = String(url)
    return new Response(routeHtml)
  })

  const response = await worker.handleRequest(new Request('https://www.josh-wolfe.com/blog/new-post'))
  const html = await response.text()

  assert.equal(new URL(requestedUrl).pathname, '/blog/new-post/index.html')
  assert.match(html, /rel="preload" as="image" href="\/blog\/new-post\/hero\.webp" fetchpriority="high"/)
})

test('injects article metadata for the model routing route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/model-routing-unlocked-how-to-pick-the-right-ai-for-every-coding-task')

  assert.match(html, /<title>Model Routing Unlocked: How to Pick the Right AI for Every Coding Task \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/model-routing-unlocked-how-to-pick-the-right-ai-for-every-coding-task"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-17T00:00:00\.000Z"/)
  assert.match(html, /property="og:image" content="https:\/\/www\.josh-wolfe\.com\/blog\/social-card\.jpg"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('injects article metadata for the AI-generated code maintenance route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/ai-generated-code-maintenance-cost')

  assert.match(html, /<title>AI-Generated Code Is Cheap to Write and Still Expensive to Own \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/ai-generated-code-maintenance-cost"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-18T00:00:00\.000Z"/)
  assert.match(html, /property="og:image" content="https:\/\/www\.josh-wolfe\.com\/blog\/ai-generated-code-maintenance-cost\/hero-meaningful\.svg"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('injects article metadata for the prompt injection runtime route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/prompt-injection-defenses-runtime-revolution')

  assert.match(html, /<title>Prompt Injection Defenses and the Runtime Revolution \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/prompt-injection-defenses-runtime-revolution"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-19T00:00:00\.000Z"/)
  assert.match(html, /property="og:image" content="https:\/\/www\.josh-wolfe\.com\/blog\/prompt-injection-defenses-runtime-revolution\/hero-meaningful\.svg"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('injects article metadata for the prompt engineering for code route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/prompt-engineering-for-code')

  assert.match(html, /<title>Prompt Engineering for Code: How to Get Production-Ready Output \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/prompt-engineering-for-code"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-20T00:00:00\.000Z"/)
  assert.match(html, /property="og:image" content="https:\/\/www\.josh-wolfe\.com\/blog\/prompt-engineering-for-code\/hero-meaningful\.webp"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('injects article metadata for the open-model AI coding route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/open-models-ai-coding-agents')

  assert.match(html, /<title>Open Models Are Your Hedge Against AI Coding Vendor Lock-In \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/open-models-ai-coding-agents"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-14T00:00:00\.000Z"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('injects article metadata for the AI agent safety route', () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const html = worker.injectRouteMeta(baseHtml, '/blog/ai-agent-file-deletion-guardrails')

  assert.match(html, /<title>When AI Coding Agents Delete Files, the Problem Is the Safety Model \| Josh Wolfe<\/title>/)
  assert.match(html, /rel="canonical" href="https:\/\/www\.josh-wolfe\.com\/blog\/ai-agent-file-deletion-guardrails"/)
  assert.match(html, /property="og:type" content="article"/)
  assert.match(html, /property="article:published_time" content="2026-07-15T00:00:00\.000Z"/)
  assert.doesNotMatch(html, /content="default description"/)
})

test('serves route-specific HTML with an observable deploy-version header', async () => {
  const routeHtml = baseHtml.replace(
    '<title>Josh Wolfe | AI-Native Lead Engineer</title>',
    '<title>Model Routing Unlocked: How to Pick the Right AI for Every Coding Task | Josh Wolfe</title>',
  )
  const worker = loadWorker(async () =>
    new Response(routeHtml, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' } }),
  )

  const response = await worker.handleRequest(
    new Request('https://www.josh-wolfe.com/blog/model-routing-unlocked-how-to-pick-the-right-ai-for-every-coding-task'),
  )
  const html = await response.text()

  assert.equal(response.status, 200)
  assert.equal(response.headers.get('x-josh-deploy-version'), worker.DEPLOY_VERSION)
  assert.match(html, /<title>Model Routing Unlocked: How to Pick the Right AI for Every Coding Task \| Josh Wolfe<\/title>/)
})

test('permanently redirects the retired model-routing duplicate to the BizBuzz publication', async () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const response = await worker.handleRequest(
    new Request('https://www.josh-wolfe.com/blog/model-routing-ai-coding-tasks'),
  )

  assert.equal(response.status, 308)
  assert.equal(
    response.headers.get('location'),
    'https://www.josh-wolfe.com/blog/model-routing-unlocked-how-to-pick-the-right-ai-for-every-coding-task',
  )
})

test('permanently redirects a transient BizBuzz retry slug to the canonical publication', async () => {
  const worker = loadWorker(async () => new Response(baseHtml))
  const response = await worker.handleRequest(
    new Request('https://www.josh-wolfe.com/blog/model-routing-for-ai-coding-tasks'),
  )

  assert.equal(response.status, 308)
  assert.equal(
    response.headers.get('location'),
    'https://www.josh-wolfe.com/blog/model-routing-unlocked-how-to-pick-the-right-ai-for-every-coding-task',
  )
})

test('wrangler config pins both production routes to this Worker', () => {
  const config = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '..', 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''),
  )

  assert.equal(config.name, 'josh-wolfe-com')
  assert.equal(config.main, 'worker.js')
  // Zone josh-wolfe.com lives in the Josh@j3-enterprises account (re-created 2026-10-14)
  assert.equal(config.account_id, 'd26416049d31166eb145d47d7b4f2a86')
  assert.equal(config.workers_dev, false)
  assert.deepEqual(
    config.routes.map((route) => route.pattern),
    ['josh-wolfe.com/*', 'www.josh-wolfe.com'],
  )
  // www has no standalone DNS record; the Worker custom domain provides it
  assert.equal(config.routes[1].custom_domain, true)
})

test('wrangler config serves dist/ through the ASSETS binding with the Worker first', () => {
  const config = JSON.parse(
    fs.readFileSync(path.resolve(__dirname, '..', 'wrangler.jsonc'), 'utf8').replace(/^\s*\/\/.*$/gm, ''),
  )

  assert.deepEqual(config.assets, {
    directory: './dist',
    binding: 'ASSETS',
    run_worker_first: true,
    html_handling: 'none',
    not_found_handling: 'none',
  })
  assert.doesNotMatch(source, /civo/i)
})

test('falls back to the SPA shell with route meta when an asset is missing', async () => {
  const requested = []
  const worker = loadWorker(async url => {
    requested.push(new URL(url).pathname)
    if (new URL(url).pathname === '/index.html') return new Response(baseHtml)
    return new Response('Not Found', { status: 404 })
  })

  const response = await worker.handleRequest(new Request('https://www.josh-wolfe.com/blog'))
  const html = await response.text()

  assert.equal(response.status, 200)
  assert.deepEqual(requested, ['/index.html'])
  assert.match(html, /<title>Field Notes on AI Software Development \| Josh Wolfe<\/title>/)
})
