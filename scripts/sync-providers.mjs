#!/usr/bin/env node
// Regenerates src/providers.catalog.json from models.dev, the open provider
// catalogue that opencode, pi and friends build their pickers from.
//
//   node scripts/sync-providers.mjs            # download and rewrite the file
//   node scripts/sync-providers.mjs --offline  # reuse a saved api.json dump
//
// models.dev carries id, name, docs, env var names, an `api` base URL and the
// @ai-sdk/* package per vendor. Providers whose URL is a template (Azure
// resource names, Bedrock regions) or that need more than a key are dropped:
// this app talks to one base URL with one bearer key, nothing else.

import { readFile, writeFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'

const SOURCE = 'https://models.dev/api.json'
const OUTPUT = fileURLToPath(new URL('../src/providers.catalog.json', import.meta.url))
const OFFLINE_DUMP = '/tmp/models-dev-api.json'

// models.dev leaves `api` out when the vendor's own SDK knows the URL.
const KNOWN_BASE_URLS = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com/v1',
  google: 'https://generativelanguage.googleapis.com/v1beta',
  xai: 'https://api.x.ai/v1',
  groq: 'https://api.groq.com/openai/v1',
  mistral: 'https://api.mistral.ai/v1',
  cerebras: 'https://api.cerebras.ai/v1',
  deepinfra: 'https://api.deepinfra.com/v1/openai',
  perplexity: 'https://api.perplexity.ai',
  togetherai: 'https://api.together.xyz/v1',
  aihubmix: 'https://aihubmix.com/v1',
  venice: 'https://api.venice.ai/api/v1',
  vercel: 'https://ai-gateway.vercel.sh/v1',
}

// Vendors that need a resource name, a region, SigV4, or a non-OpenAI protocol.
const SKIP = new Set([
  'amazon-bedrock',
  'azure',
  'azure-cognitive-services',
  'google-vertex',
  'google-vertex-anthropic',
  'watsonx',
  'sap-ai-core',
  'salad-cloud',
  'gitlab',
  'cloudflare-ai-gateway',
  'cloudflare-workers-ai',
  'snowflake-cortex',
  'databricks',
  'neon',
  'infomaniak',
  'cohere',
  'qvac',
])

const NATIVE_KINDS = {
  openai: 'openai',
  anthropic: 'anthropic',
  google: 'gemini',
}

// How the picker orders things: these come first, in this order, then A–Z.
const POPULAR = [
  'openai',
  'anthropic',
  'google',
  'deepseek',
  'openrouter',
  'moonshotai',
  'moonshotai-cn',
  'zhipuai',
  'alibaba',
  'alibaba-cn',
  'minimax',
  'minimax-cn',
  'xiaomi',
  'stepfun',
  'siliconflow',
  'siliconflow-cn',
  'volcengine',
  'tencent-tokenhub',
  'xai',
  'groq',
  'mistral',
  'cerebras',
  'perplexity',
  'togetherai',
  'fireworks-ai',
  'deepinfra',
  'nvidia',
  'huggingface',
  'ollama-cloud',
  'lmstudio',
  'vercel',
  'github-copilot',
]

const kindFor = (id, npmPackage) => {
  if (NATIVE_KINDS[id]) return NATIVE_KINDS[id]
  if (npmPackage === '@ai-sdk/openai' && id === 'openai') return 'openai'
  if (npmPackage === '@ai-sdk/anthropic' && id === 'anthropic') return 'anthropic'
  if (npmPackage === '@ai-sdk/google' && id === 'google') return 'gemini'
  return 'openai-compatible'
}

// The native SDKs build their own paths (`/v1/messages`, `/v1beta/...`), so a
// vendor on a native kind has to keep the base URL this app's SDKs expect.
const KIND_BASE_URLS = {
  openai: 'https://api.openai.com/v1',
  anthropic: 'https://api.anthropic.com',
  gemini: 'https://generativelanguage.googleapis.com',
}

const asBaseUrl = (value) => {
  if (typeof value !== 'string') return null
  const trimmed = value.trim()
  if (!trimmed || trimmed.includes('{') || trimmed.includes('}')) return null
  if (!/^https?:\/\//i.test(trimmed)) return null
  return trimmed.replace(/\/+$/, '')
}

const load = async () => {
  if (process.argv.includes('--offline')) {
    return JSON.parse(await readFile(OFFLINE_DUMP, 'utf8'))
  }
  const response = await fetch(SOURCE, { headers: { accept: 'application/json' } })
  if (!response.ok) throw new Error(`${SOURCE} answered ${response.status}`)
  return response.json()
}

const catalog = await load()
const providers = []

for (const [id, entry] of Object.entries(catalog)) {
  if (SKIP.has(id)) continue
  const kind = kindFor(id, entry.npm)
  const baseUrl = KIND_BASE_URLS[kind] ?? asBaseUrl(entry.api) ?? KNOWN_BASE_URLS[id]
  if (!baseUrl) continue
  providers.push({
    id,
    name: entry.name ?? id,
    kind,
    baseUrl,
    ...(Array.isArray(entry.env) && entry.env.length ? { env: entry.env } : {}),
    ...(entry.doc ? { doc: entry.doc } : {}),
  })
}

const rank = (provider) => {
  const index = POPULAR.indexOf(provider.id)
  return index === -1 ? POPULAR.length : index
}

providers.sort((left, right) => rank(left) - rank(right) || left.name.localeCompare(right.name))

const payload = {
  source: SOURCE,
  syncedAt: new Date().toISOString().slice(0, 10),
  providers,
}

await writeFile(OUTPUT, `${JSON.stringify(payload, null, 2)}\n`)
console.log(`${providers.length} providers written to src/providers.catalog.json`)
