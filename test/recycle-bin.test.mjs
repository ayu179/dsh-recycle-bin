import test from 'node:test'
import assert from 'node:assert/strict'
import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { DAY_MS, RecycleBinError, RecycleBinStore } from '../lib/recycle-bin.js'
import { RecycleBinService } from '../lib/service.js'

class FakeWorkspace {
  constructor(registry, id, workspacePath, title, sessionIds = []) {
    this.registry = registry
    this.id = id
    this.path = workspacePath
    this.title = title
    this.items = [...sessionIds]
  }
  get sessionIds() { return [...this.items] }
  async attachSession(id) {
    this.registry.calls.push(`attach:${id}`)
    if (!this.items.includes(id)) this.items.unshift(id)
  }
  async detachSession(id) {
    this.registry.calls.push(`detach:${id}`)
    this.items = this.items.filter((entry) => entry !== id)
  }
  async insertSessionBefore(id, before) {
    this.registry.calls.push(`move:${id}:${before ?? 'end'}`)
    assert.ok(this.items.includes(id), 'moved session must be attached')
    const without = this.items.filter((entry) => entry !== id)
    if (before === undefined) {
      this.items = [...without, id]
    } else {
      assert.ok(without.includes(before), 'anchor must be present')
      without.splice(without.indexOf(before), 0, id)
      this.items = without
    }
  }
}

class FakeWorkspaceRegistry {
  constructor() {
    this.workspaces = []
    this.archivedSessionIds = []
    this.pinnedSessionIds = []
    this.calls = []
  }
  seedWorkspace(id, workspacePath, title, sessionIds) {
    const workspace = new FakeWorkspace(this, id, workspacePath, title, sessionIds)
    this.workspaces.push(workspace)
    return workspace
  }
  get(id) { return this.workspaces.find((workspace) => workspace.id === id) }
  list() { return this.workspaces }
  async resolveByPath(target) {
    return this.workspaces.find((workspace) => path.resolve(workspace.path) === path.resolve(target))
  }
  async create(target, title) {
    this.calls.push(`create:${target}`)
    const workspace = new FakeWorkspace(this, `workspace-${this.workspaces.length + 1}`, target, title)
    this.workspaces.push(workspace)
    return workspace
  }
  async archiveSession(id) {
    this.calls.push(`archive:${id}`)
    if (!this.archivedSessionIds.includes(id)) this.archivedSessionIds.push(id)
    this.pinnedSessionIds = this.pinnedSessionIds.filter((entry) => entry !== id)
  }
  async unarchiveSession(id) {
    this.calls.push(`unarchive:${id}`)
    this.archivedSessionIds = this.archivedSessionIds.filter((entry) => entry !== id)
  }
  async pinSession(id) {
    this.calls.push(`pin:${id}`)
    if (!this.pinnedSessionIds.includes(id)) this.pinnedSessionIds.unshift(id)
  }
  async unpinSession(id) {
    this.calls.push(`unpin:${id}`)
    this.pinnedSessionIds = this.pinnedSessionIds.filter((entry) => entry !== id)
  }
}

async function harness(t, options = {}) {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-recycle-bin-test-'))
  t.after(() => fs.rm(temp, { recursive: true, force: true }))
  const dshHome = path.join(temp, 'dsh-home')
  const sessionRoot = path.join(dshHome, 'sessions', '--project--')
  const cacheDir = path.join(dshHome, 'storages', 'session_projcache', 'sessions')
  await fs.mkdir(sessionRoot, { recursive: true })
  await fs.mkdir(cacheDir, { recursive: true })

  let clock = options.now ?? Date.parse('2026-12-26T10:00:00.000Z')
  const registry = new FakeWorkspaceRegistry()
  const stored = new Map()
  const titles = new Map()
  const agents = new Map()
  const sessions = new Map()
  const emitted = []
  const calls = []
  const project = options.workspacePath ?? path.join(temp, 'project')
  await fs.mkdir(project, { recursive: true })

  async function createSession(id, { title = `Title ${id}`, workspace = undefined, archived = false, pinned = false } = {}) {
    const directory = path.join(sessionRoot, id)
    await fs.mkdir(directory, { recursive: true })
    const file = path.join(directory, 'session.v4.jsonl.zstd')
    await fs.writeFile(file, `dummy-log-${id}`)
    await fs.writeFile(path.join(directory, 'extra.bin'), Buffer.alloc(1024, 7))
    await fs.writeFile(path.join(cacheDir, `${id}.json`), '{"cached":true}')
    stored.set(id, {
      header: { id, cwd: project },
      sizeBytes: 16,
      location: { kind: 'jsonl', path: file },
    })
    titles.set(id, title)
    if (workspace !== undefined && !workspace.items.includes(id)) workspace.items.push(id)
    if (archived) registry.archivedSessionIds.push(id)
    if (pinned) registry.pinnedSessionIds.unshift(id)
  }

  const ctx = {
    logger: () => ({ info() {}, warn() {}, error() {} }),
    workspaceRegistry: registry,
    sessionPersistence: {
      async stat(id) { return stored.get(id) },
    },
    sessionQuery: {
      async readTitle(id) { return titles.has(id) ? { title: titles.get(id) } : undefined },
    },
    sessionController: {
      async list() {
        return { items: [...stored.values()].map((entry) => ({ sessionId: entry.header.id, title: titles.get(entry.header.id) })) }
      },
    },
    agents: { get: (id) => agents.get(id) },
    sessions: { get: (id) => sessions.get(id) },
    get(name) {
      if (name === 'agentLoop') return options.agentLoop
      return undefined
    },
    async waterfall(_event, _request, fallback) {
      if (typeof options.activity === 'function') return options.activity()
      return fallback()
    },
    emit(event, ...args) { emitted.push([event, ...args]) },
  }
  const service = new RecycleBinService(ctx, {
    dshHome,
    now: () => clock,
    ...(options.rootDir === undefined ? {} : { rootDir: options.rootDir }),
  })
  await service.init()
  t.after(() => service.dispose())
  return {
    temp, dshHome, sessionRoot, cacheDir, project, service, registry, stored, titles, agents, sessions, emitted, calls,
    setClock(value) { clock = value },
    advance(ms) { clock += ms },
    createSession,
  }
}

test('store starts empty with 14-day retention and validates retention changes', async (t) => {
  const temp = await fs.mkdtemp(path.join(os.tmpdir(), 'dsh-recycle-bin-store-'))
  t.after(() => fs.rm(temp, { recursive: true, force: true }))
  const store = new RecycleBinStore({ rootDir: path.join(temp, 'bin'), now: () => 1000 })
  await store.init()
  assert.deepEqual(store.snapshotNow(), { version: 1, retentionDays: 14, now: 1000, items: [] })
  await assert.rejects(() => store.setRetention(7), (error) => error instanceof RecycleBinError && error.code === 'invalid_retention')
})

test('delete moves the whole conversation directory and records restore metadata', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a', 'session-b'])
  await env.createSession('session-a', { title: 'A title', workspace })
  await env.createSession('session-b', { title: 'B title', workspace })

  const result = await env.service.deleteSession('session-a')
  assert.equal(result.removedSessionId, 'session-a')
  assert.equal(result.snapshot.items.length, 1)
  assert.deepEqual(result.snapshot.items[0], {
    sessionId: 'session-a',
    title: 'A title',
    cwd: env.project,
    workspaceId: 'w1',
    workspacePath: env.project,
    workspaceTitle: 'ds',
    wasArchived: false,
    wasPinned: false,
    deletedAt: Date.parse('2026-12-26T10:00:00.000Z'),
    expiresAt: Date.parse('2026-12-26T10:00:00.000Z') + 14 * DAY_MS,
    remainingMs: 14 * DAY_MS,
    sizeBytes: Buffer.byteLength('dummy-log-session-a') + 1024,
    fileCount: 2,
  })
  assert.equal(await fs.stat(path.join(env.sessionRoot, 'session-a')).then(() => true, () => false), false)
  assert.equal(await fs.readFile(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a', 'session.v4.jsonl.zstd'), 'utf8'), 'dummy-log-session-a')
  assert.deepEqual(workspace.sessionIds, ['session-b'])
  assert.ok(env.registry.calls.includes('detach:session-a'))
  assert.deepEqual(env.emitted, [['api-session/removed', 'session-a']])
  assert.ok(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'manifest.json')))
  assert.deepEqual(await fs.readdir(path.join(env.dshHome, 'recycle-bin', 'pending')), [])
  await assert.rejects(() => env.service.deleteSession('session-a'), (error) => error.code === 'already_in_bin')
})

test('both retention options reschedule existing items; expiration purges logs and cache', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a'])
  await env.createSession('session-a', { workspace })
  const originalDeletedAt = Date.parse('2026-12-26T10:00:00.000Z')
  await env.service.deleteSession('session-a')

  const thirty = await env.service.setRetention(30)
  assert.equal(thirty.snapshot.retentionDays, 30)
  assert.equal(thirty.snapshot.items[0].expiresAt, originalDeletedAt + 30 * DAY_MS)
  assert.equal(thirty.expiredCount, 0)
  const fourteen = await env.service.setRetention(14)
  assert.equal(fourteen.snapshot.items[0].expiresAt, originalDeletedAt + 14 * DAY_MS)
  await assert.rejects(() => env.service.setRetention(15), (error) => error.code === 'invalid_retention')

  env.setClock(originalDeletedAt + 14 * DAY_MS - 1)
  let swept = await env.service.sweepExpiredStored()
  assert.deepEqual(swept.removed, [])
  assert.equal(env.service.snapshotNow().items.length, 1)

  env.setClock(originalDeletedAt + 14 * DAY_MS)
  swept = await env.service.sweepExpiredStored()
  assert.deepEqual(swept.removed, ['session-a'])
  assert.equal(env.service.snapshotNow().items.length, 0)
  assert.equal(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a')).then(() => true, () => false), false)
  assert.equal(await fs.stat(path.join(env.cacheDir, 'session-a.json')).then(() => true, () => false), false)
  assert.deepEqual(JSON.parse(await fs.readFile(path.join(env.dshHome, 'recycle-bin', 'manifest.json'), 'utf8')).items, [])
})

test('shortening retention immediately purges newly expired items', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a'])
  await env.createSession('session-a', { workspace })
  const base = Date.parse('2026-12-26T10:00:00.000Z')
  await env.service.deleteSession('session-a')
  await env.service.setRetention(30)
  // 14 days have already elapsed; moving back to the 14-day option makes it immediately overdue.
  env.setClock(base + 14 * DAY_MS + 20)
  const result = await env.service.setRetention(14)
  assert.equal(result.expiredCount, 1)
  assert.equal(result.snapshot.items.length, 0)
  assert.equal(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a')).then(() => true, () => false), false)
})

test('restore returns logs, order, pin state, and announces the session again', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a', 'session-b', 'session-c'])
  await env.createSession('session-a', { title: 'A', workspace, pinned: true })
  await env.createSession('session-b', { title: 'B', workspace })
  await env.createSession('session-c', { title: 'C', workspace })
  await env.service.deleteSession('session-a')
  assert.equal(env.registry.pinnedSessionIds.includes('session-a'), false)
  assert.deepEqual(workspace.sessionIds, ['session-b', 'session-c'])
  env.registry.calls.length = 0

  const result = await env.service.restoreSession('session-a')
  assert.equal(result.workspaceTitle, 'ds')
  assert.equal(result.ungrouped, false)
  assert.equal(result.folderMissing, false)
  assert.equal(result.snapshot.items.length, 0)
  assert.deepEqual(workspace.sessionIds, ['session-a', 'session-b', 'session-c'])
  assert.ok(env.registry.calls.includes('attach:session-a'))
  assert.ok(env.registry.calls.includes('move:session-a:session-b'))
  assert.ok(env.registry.calls.includes('pin:session-a'))
  assert.equal(env.emitted.at(-1)[0], 'api-session/added')
  assert.deepEqual(env.emitted.at(-1)[1], { sessionId: 'session-a', title: 'A' })
  assert.equal(await fs.readFile(path.join(env.sessionRoot, 'session-a', 'session.v4.jsonl.zstd'), 'utf8'), 'dummy-log-session-a')
  assert.equal(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a')).then(() => true, () => false), false)
})

test('restore preserves archived state and recreates a missing workspace only when its folder exists', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a', 'session-b'])
  await env.createSession('session-a', { workspace, archived: true })
  await env.createSession('session-b', { workspace })
  await env.service.deleteSession('session-a')
  assert.equal(env.registry.archivedSessionIds.includes('session-a'), false)
  env.registry.calls.length = 0

  const restored = await env.service.restoreSession('session-a')
  assert.equal(restored.folderMissing, false)
  assert.ok(env.registry.calls.includes('archive:session-a'))
  assert.deepEqual(env.registry.archivedSessionIds, ['session-a'])
  assert.deepEqual(workspace.sessionIds, ['session-a', 'session-b'])

  // Remove the workspace registration while the folder still exists; restoring recreates it.
  await env.service.deleteSession('session-b')
  env.registry.workspaces = []
  const recreated = await env.service.restoreSession('session-b')
  assert.equal(recreated.workspaceTitle, 'ds')
  assert.equal(recreated.ungrouped, false)
  assert.ok(env.registry.calls.includes(`create:${env.project}`))
})

test('active work is refused without touching files; restore conflict leaves the item safely in the bin', async (t) => {
  const env = await harness(t, { activity: () => [{ kind: 'turn' }] })
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a'])
  await env.createSession('session-a', { workspace })
  await assert.rejects(() => env.service.deleteSession('session-a'), (error) => error.code === 'session_active' && error.status === 409)
  assert.ok(await fs.stat(path.join(env.sessionRoot, 'session-a', 'session.v4.jsonl.zstd')))
  assert.deepEqual(workspace.sessionIds, ['session-a'])
  assert.equal(env.service.snapshotNow().items.length, 0)

  const env2 = await harness(t)
  const workspace2 = env2.registry.seedWorkspace('w1', env2.project, 'ds', ['session-a'])
  await env2.createSession('session-a', { workspace: workspace2 })
  await env2.service.deleteSession('session-a')
  await fs.mkdir(path.join(env2.sessionRoot, 'session-a'), { recursive: true })
  await fs.writeFile(path.join(env2.sessionRoot, 'session-a', 'new-content'), 'do not overwrite')
  await assert.rejects(() => env2.service.restoreSession('session-a'), (error) => error.code === 'restore_conflict' && error.status === 409)
  assert.equal(env2.service.snapshotNow().items.length, 1)
  assert.equal(await fs.readFile(path.join(env2.sessionRoot, 'session-a', 'new-content'), 'utf8'), 'do not overwrite')
  assert.ok(await fs.stat(path.join(env2.dshHome, 'recycle-bin', 'items', 'session-a', 'session.v4.jsonl.zstd')))
})

test('permanent delete removes logs, projection cache, and manifest entry', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a'])
  await env.createSession('session-a', { workspace })
  await env.service.deleteSession('session-a')
  const result = await env.service.purgeSession('session-a')
  assert.equal(result.snapshot.items.length, 0)
  assert.equal(result.title, 'Title session-a')
  assert.equal(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a')).then(() => true, () => false), false)
  assert.equal(await fs.stat(path.join(env.cacheDir, 'session-a.json')).then(() => true, () => false), false)
  await assert.rejects(() => env.service.purgeSession('session-a'), (error) => error.code === 'item_not_found')
})

test('a manifest write failure during restore rolls the item back into the bin', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a', 'session-b'])
  await env.createSession('session-a', { title: 'A', workspace })
  await env.createSession('session-b', { title: 'B', workspace })
  await env.service.deleteSession('session-a')

  const save = env.service.store.saveManifest.bind(env.service.store)
  let failOnce = true
  env.service.store.saveManifest = async () => {
    if (failOnce) {
      failOnce = false
      throw new Error('simulated manifest write failure')
    }
    return save()
  }

  await assert.rejects(
    () => env.service.restoreSession('session-a'),
    (error) => error instanceof RecycleBinError && error.code === 'restore_failed',
  )
  assert.equal(env.service.snapshotNow().items.length, 1)
  assert.deepEqual(workspace.sessionIds, ['session-b'])
  assert.deepEqual(env.registry.archivedSessionIds, [])
  assert.ok(await fs.stat(path.join(env.dshHome, 'recycle-bin', 'items', 'session-a', 'session.v4.jsonl.zstd')))
  assert.equal(await fs.stat(path.join(env.sessionRoot, 'session-a')).then(() => true, () => false), false)

  // A later attempt is not stuck: it can complete normally.
  const restored = await env.service.restoreSession('session-a')
  assert.equal(restored.snapshot.items.length, 0)
  assert.deepEqual(workspace.sessionIds, ['session-a', 'session-b'])
})

test('an interrupted moved delete is completed on the next startup', async (t) => {
  const env = await harness(t)
  const workspace = env.registry.seedWorkspace('w1', env.project, 'ds', ['session-a', 'session-b'])
  await env.createSession('session-a', { workspace })
  await env.createSession('session-b', { workspace })
  // Simulate a crash after the logs were moved and detached, before the manifest was saved.
  const binDir = path.join(env.dshHome, 'recycle-bin', 'items', 'session-a')
  await fs.rename(path.join(env.sessionRoot, 'session-a'), binDir)
  workspace.items = workspace.items.filter((id) => id !== 'session-a')
  const item = {
    sessionId: 'session-a', title: 'Recovered', cwd: env.project,
    workspaceId: 'w1', workspacePath: env.project, workspaceTitle: 'ds',
    originalIndex: 0, afterSessionIds: ['session-b'], wasArchived: false, wasPinned: false,
    deletedAt: Date.parse('2026-12-26T10:00:00.000Z'), expiresAt: Date.parse('2026-12-26T10:00:00.000Z') + 14 * DAY_MS,
    sourceDir: path.join(env.sessionRoot, 'session-a'), sizeBytes: 1040, fileCount: 2,
  }
  await fs.mkdir(path.join(env.dshHome, 'recycle-bin', 'pending'), { recursive: true })
  await fs.writeFile(path.join(env.dshHome, 'recycle-bin', 'pending', 'session-a.json'), JSON.stringify({ phase: 'moved', item }))
  const restarted = new RecycleBinService(env.service.ctx, { dshHome: env.dshHome })
  await restarted.init()
  t.after(() => restarted.dispose())
  assert.equal(restarted.snapshotNow().items.length, 1)
  assert.equal(restarted.snapshotNow().items[0].title, 'Recovered')
  assert.deepEqual(await fs.readdir(path.join(env.dshHome, 'recycle-bin', 'pending')), [])
})
