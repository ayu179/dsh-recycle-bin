/**
 * dsh-Recycle Bin — Host half.
 *
 * Registers owner-only exact Fetch routes below /api and delegates all work to
 * the DSH-aware service. The Client half is served from ./client.js.
 */

import { RecycleBinError } from './lib/recycle-bin.js'
import { RecycleBinService } from './lib/service.js'

const API_ROOT = '/api/dsh-recycle-bin/v1'

export const name = 'dsh-recycle-bin'

export const inject = [
  'connection',
  'sessionPersistence',
  'sessionQuery',
  'sessionController',
  'workspaceRegistry',
  'agents',
  'sessions',
  'agentLoop',
]

function json(status, body) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'x-content-type-options': 'nosniff',
    },
  })
}

async function readJson(request) {
  const text = await request.text()
  if (text.length > 100_000) {
    throw new RecycleBinError('invalid_request', 'The request body is too large.', 400)
  }
  let body
  try {
    body = JSON.parse(text)
  } catch {
    throw new RecycleBinError('invalid_request', 'The request body is not valid JSON.', 400)
  }
  if (body === null || typeof body !== 'object' || Array.isArray(body)) {
    throw new RecycleBinError('invalid_request', 'The request body must be a JSON object.', 400)
  }
  return body
}

function errorBody(error) {
  if (error instanceof RecycleBinError) {
    return {
      status: error.status,
      body: {
        ok: false,
        error: {
          code: error.code,
          message: error.message,
          ...(error.details === undefined ? {} : { details: error.details }),
        },
      },
    }
  }
  return undefined
}

/**
 * @param {import('@deepseek-ai/cordis').Context} ctx
 */
export async function apply(ctx) {
  const service = new RecycleBinService(ctx)
  await service.init()
  ctx.effect(() => () => service.dispose(), 'dsh-recycle-bin: expiry timer')

  const register = (path, method, handle) => {
    ctx.effect(() => ctx.connection.fetch.register({
      path: `${API_ROOT}/${path}`,
      methods: [method],
      requestBody: 'buffered',
      async fetch(request) {
        try {
          const value = await handle(request)
          return json(200, { ok: true, value })
        } catch (error) {
          const expected = errorBody(error)
          if (expected !== undefined) return json(expected.status, expected.body)
          service.log.error(`dsh-recycle-bin ${request.method} ${new URL(request.url).pathname} failed: ${error?.stack ?? String(error)}`)
          return json(500, {
            ok: false,
            error: { code: 'internal', message: 'The recycle-bin operation failed unexpectedly.' },
          })
        }
      },
    }), `dsh-recycle-bin: ${method} ${path}`)
  }

  register('state', 'GET', () => service.snapshot())

  register('delete', 'POST', async (request) => {
    const body = await readJson(request)
    return service.deleteSession(body.sessionId)
  })

  register('restore', 'POST', async (request) => {
    const body = await readJson(request)
    return service.restoreSession(body.sessionId)
  })

  register('retention', 'POST', async (request) => {
    const body = await readJson(request)
    return service.setRetention(body.days)
  })

  register('purge', 'POST', async (request) => {
    const body = await readJson(request)
    return service.purgeSession(body.sessionId)
  })
}
