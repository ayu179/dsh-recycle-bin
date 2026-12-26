/**
 * File-system and manifest layer for dsh-Recycle Bin.
 *
 * The store knows nothing about Cordis or DSH. It owns the on-disk format:
 * one JSON manifest, one pending-operation journal per interrupted delete,
 * and one directory per conversation while it is in the recycle bin.
 */

import { promises as fs } from 'node:fs'
import path from 'node:path'

export const DAY_MS = 24 * 60 * 60 * 1000
export const RETENTION_OPTIONS = Object.freeze([14, 30])
export const MANIFEST_VERSION = 1

const SESSION_ID_RE = /^[A-Za-z0-9._:-]{1,200}$/

/** An expected, user-visible failure with a stable code for the Client. */
export class RecycleBinError extends Error {
  constructor(code, message, status = 400, details = undefined) {
    super(message)
    this.name = 'RecycleBinError'
    this.code = code
    this.status = status
    this.details = details
  }
}

export function isValidSessionId(value) {
  return typeof value === 'string' && SESSION_ID_RE.test(value) && value !== '.' && value !== '..'
}

export function isRetentionDays(value) {
  return value === 14 || value === 30
}

export async function pathExists(target) {
  try {
    await fs.access(target)
    return true
  } catch (error) {
    if (error?.code === 'ENOENT') return false
    throw error
  }
}

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

/** Write one JSON value through a same-directory temporary file and rename. */
export async function writeJsonAtomic(target, value) {
  await fs.mkdir(path.dirname(target), { recursive: true })
  const temporary = `${target}.${process.pid}.${Date.now().toString(36)}.${Math.random().toString(36).slice(2)}.tmp`
  const text = `${JSON.stringify(value, null, 2)}\n`
  try {
    await fs.writeFile(temporary, text, 'utf8')
    for (let attempt = 0; ; attempt += 1) {
      try {
        await fs.rename(temporary, target)
        return
      } catch (error) {
        const transient = error?.code === 'EPERM' || error?.code === 'EACCES' || error?.code === 'EBUSY'
        if (!transient || attempt >= 4) throw error
        await sleep(30 * (attempt + 1))
      }
    }
  } catch (error) {
    await fs.rm(temporary, { force: true }).catch(() => {})
    throw error
  }
}

/**
 * Move a directory atomically on one volume and copy-then-remove across
 * volumes. Callers always check that the destination does not exist first.
 */
export async function moveDirectory(source, destination) {
  await fs.mkdir(path.dirname(destination), { recursive: true })
  try {
    await fs.rename(source, destination)
    return
  } catch (error) {
    if (error?.code !== 'EXDEV') throw error
  }
  await fs.cp(source, destination, {
    recursive: true,
    force: false,
    errorOnExist: true,
    preserveTimestamps: true,
  })
  await fs.rm(source, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}

export async function directoryStats(directory) {
  let sizeBytes = 0
  let fileCount = 0
  async function visit(current) {
    const entries = await fs.readdir(current, { withFileTypes: true })
    for (const entry of entries) {
      const fullPath = path.join(current, entry.name)
      if (entry.isDirectory()) {
        await visit(fullPath)
        continue
      }
      try {
        const stats = await fs.stat(fullPath)
        sizeBytes += stats.size
        fileCount += 1
      } catch (error) {
        if (error?.code !== 'ENOENT') throw error
      }
    }
  }
  await visit(directory)
  return { sizeBytes, fileCount }
}

function requireString(value, fallback = undefined) {
  return typeof value === 'string' ? value : fallback
}

function requireNullableString(value) {
  return typeof value === 'string' && value.length > 0 ? value : null
}

function normalizeItem(raw, label) {
  if (raw === null || typeof raw !== 'object' || Array.isArray(raw)) {
    throw new RecycleBinError('manifest_corrupt', `${label} is not an object`, 500)
  }
  if (!isValidSessionId(raw.sessionId)) {
    throw new RecycleBinError('manifest_corrupt', `${label} has an invalid session id`, 500)
  }
  if (typeof raw.sourceDir !== 'string' || !path.isAbsolute(raw.sourceDir)) {
    throw new RecycleBinError('manifest_corrupt', `${label} has an invalid source directory`, 500)
  }
  if (!Number.isFinite(raw.deletedAt) || !Number.isFinite(raw.expiresAt)) {
    throw new RecycleBinError('manifest_corrupt', `${label} has invalid retention timestamps`, 500)
  }
  const afterSessionIds = Array.isArray(raw.afterSessionIds)
    ? raw.afterSessionIds.filter((entry) => typeof entry === 'string')
    : []
  return {
    sessionId: raw.sessionId,
    title: requireNullableString(raw.title),
    cwd: requireNullableString(raw.cwd),
    workspaceId: requireNullableString(raw.workspaceId),
    workspacePath: requireNullableString(raw.workspacePath),
    workspaceTitle: requireNullableString(raw.workspaceTitle),
    originalIndex: Number.isInteger(raw.originalIndex) && raw.originalIndex >= 0 ? raw.originalIndex : 0,
    afterSessionIds,
    wasArchived: raw.wasArchived === true,
    wasPinned: raw.wasPinned === true,
    deletedAt: raw.deletedAt,
    expiresAt: raw.expiresAt,
    sourceDir: path.resolve(raw.sourceDir),
    sizeBytes: Number.isFinite(raw.sizeBytes) && raw.sizeBytes >= 0 ? raw.sizeBytes : 0,
    fileCount: Number.isInteger(raw.fileCount) && raw.fileCount >= 0 ? raw.fileCount : 0,
  }
}

function emptyManifest() {
  return { version: MANIFEST_VERSION, retentionDays: 14, items: [] }
}

/** Public, detached view of one bin entry. Host-only fields never leave the Host. */
export function publicItem(item, now) {
  return {
    sessionId: item.sessionId,
    title: item.title,
    cwd: item.cwd,
    workspaceId: item.workspaceId,
    workspacePath: item.workspacePath,
    workspaceTitle: item.workspaceTitle,
    wasArchived: item.wasArchived,
    wasPinned: item.wasPinned,
    deletedAt: item.deletedAt,
    expiresAt: item.expiresAt,
    remainingMs: Math.max(0, item.expiresAt - now),
    sizeBytes: item.sizeBytes,
    fileCount: item.fileCount,
  }
}

export class RecycleBinStore {
  /**
   * @param {object} options
   * @param {string} options.rootDir - Directory owned by the plugin, normally <DSH_HOME>/recycle-bin.
   * @param {string} [options.sessionRoot] - DSH JSONL session root, retained for diagnostics and tests.
   * @param {string} [options.projectionCacheDir] - DSH per-session projection-cache directory.
   * @param {() => number} [options.now] - Clock, injectable for tests.
   */
  constructor({ rootDir, sessionRoot, projectionCacheDir, now = () => Date.now() }) {
    this.rootDir = path.resolve(rootDir)
    this.sessionRoot = sessionRoot === undefined ? undefined : path.resolve(sessionRoot)
    this.projectionCacheDir = projectionCacheDir === undefined
      ? undefined
      : path.resolve(projectionCacheDir)
    this.now = now
    this.itemsDir = path.join(this.rootDir, 'items')
    this.pendingDir = path.join(this.rootDir, 'pending')
    this.manifestPath = path.join(this.rootDir, 'manifest.json')
    this.manifest = emptyManifest()
  }

  async init() {
    await fs.mkdir(this.itemsDir, { recursive: true })
    await fs.mkdir(this.pendingDir, { recursive: true })
    await this.loadManifest()
  }

  async loadManifest() {
    let text
    try {
      text = await fs.readFile(this.manifestPath, 'utf8')
    } catch (error) {
      if (error?.code !== 'ENOENT') throw error
      this.manifest = emptyManifest()
      return
    }
    let raw
    try {
      raw = JSON.parse(text)
    } catch (error) {
      throw new RecycleBinError('manifest_corrupt', `Cannot read the recycle-bin manifest: ${error.message}`, 500)
    }
    if (raw === null || typeof raw !== 'object' || raw.version !== MANIFEST_VERSION) {
      throw new RecycleBinError('manifest_corrupt', 'The recycle-bin manifest has an unsupported format.', 500)
    }
    if (!isRetentionDays(raw.retentionDays)) {
      throw new RecycleBinError('manifest_corrupt', 'The recycle-bin manifest has an invalid retention period.', 500)
    }
    if (!Array.isArray(raw.items)) {
      throw new RecycleBinError('manifest_corrupt', 'The recycle-bin manifest has no item list.', 500)
    }
    const seen = new Set()
    const items = raw.items.map((entry, index) => {
      const item = normalizeItem(entry, `Recycle-bin item ${index + 1}`)
      if (seen.has(item.sessionId)) {
        throw new RecycleBinError('manifest_corrupt', `The recycle-bin manifest repeats ${item.sessionId}.`, 500)
      }
      seen.add(item.sessionId)
      return item
    })
    this.manifest = { version: MANIFEST_VERSION, retentionDays: raw.retentionDays, items }
  }

  async saveManifest() {
    const manifest = {
      version: MANIFEST_VERSION,
      retentionDays: this.manifest.retentionDays,
      items: this.sortedItems(),
    }
    this.manifest = manifest
    await writeJsonAtomic(this.manifestPath, {
      ...manifest,
      updatedAt: new Date(this.now()).toISOString(),
    })
  }

  sortedItems() {
    return [...this.manifest.items].sort((left, right) =>
      right.deletedAt - left.deletedAt || left.sessionId.localeCompare(right.sessionId))
  }

  snapshotNow() {
    const now = this.now()
    return {
      version: MANIFEST_VERSION,
      retentionDays: this.manifest.retentionDays,
      now,
      items: this.sortedItems().map((item) => publicItem(item, now)),
    }
  }

  find(sessionId) {
    return this.manifest.items.find((item) => item.sessionId === sessionId)
  }

  itemDir(sessionId) {
    if (!isValidSessionId(sessionId)) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    const directory = path.join(this.itemsDir, sessionId)
    if (path.dirname(directory) !== this.itemsDir) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    return directory
  }

  pendingPath(sessionId) {
    return path.join(this.pendingDir, `${sessionId}.json`)
  }

  async setRetention(days) {
    if (!isRetentionDays(days)) {
      throw new RecycleBinError('invalid_retention', 'Retention must be 14 or 30 days.', 400)
    }
    this.manifest = {
      ...this.manifest,
      retentionDays: days,
      items: this.manifest.items.map((item) => ({
        ...item,
        expiresAt: item.deletedAt + days * DAY_MS,
      })),
    }
    await this.saveManifest()
  }

  async writePending(item, phase) {
    if (!isValidSessionId(item.sessionId)) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    await writeJsonAtomic(this.pendingPath(item.sessionId), {
      phase,
      item,
      writtenAt: this.now(),
    })
  }

  async removePending(sessionId) {
    await fs.rm(this.pendingPath(sessionId), { force: true })
  }

  async readPending() {
    let names
    try {
      names = await fs.readdir(this.pendingDir)
    } catch (error) {
      if (error?.code === 'ENOENT') return []
      throw error
    }
    const entries = []
    for (const name of names) {
      if (!name.endsWith('.json')) continue
      const file = path.join(this.pendingDir, name)
      try {
        const raw = JSON.parse(await fs.readFile(file, 'utf8'))
        if ((raw.phase !== 'moving' && raw.phase !== 'moved') || raw.item === undefined) {
          entries.push({ file, error: new Error('unknown pending phase') })
          continue
        }
        entries.push({ file, phase: raw.phase, item: normalizeItem(raw.item, file) })
      } catch (error) {
        entries.push({ file, error })
      }
    }
    return entries
  }

  async moveItemToBin(item) {
    const destination = this.itemDir(item.sessionId)
    if (await pathExists(destination)) {
      throw new RecycleBinError('bin_collision', 'An item with the same conversation id already exists in the recycle bin.', 409)
    }
    await fs.mkdir(this.itemsDir, { recursive: true })
    await moveDirectory(item.sourceDir, destination)
  }

  async moveItemBack(item) {
    const destination = path.resolve(item.sourceDir)
    if (await pathExists(destination)) {
      throw new RecycleBinError('restore_conflict', 'The original location already contains data for this conversation.', 409)
    }
    await fs.mkdir(path.dirname(destination), { recursive: true })
    await moveDirectory(this.itemDir(item.sessionId), destination)
  }

  async purgeArtifacts(item) {
    await fs.rm(this.itemDir(item.sessionId), {
      recursive: true,
      force: true,
      maxRetries: 5,
      retryDelay: 100,
    })
    if (this.projectionCacheDir !== undefined) {
      const cacheFile = path.join(this.projectionCacheDir, `${item.sessionId}.json`)
      if (path.dirname(cacheFile) === this.projectionCacheDir) {
        await fs.rm(cacheFile, { force: true, maxRetries: 3, retryDelay: 80 })
      }
    }
  }

  async purgeEntry(sessionId) {
    const item = this.find(sessionId)
    if (item === undefined) {
      throw new RecycleBinError('item_not_found', 'That conversation is no longer in the recycle bin.', 404)
    }
    await this.purgeArtifacts(item)
    this.manifest = {
      ...this.manifest,
      items: this.manifest.items.filter((entry) => entry.sessionId !== sessionId),
    }
    await this.saveManifest()
    return item
  }

  async sweepExpired(now = this.now()) {
    const removed = []
    const failed = []
    for (const item of this.sortedItems()) {
      if (item.expiresAt > now) continue
      try {
        await this.purgeArtifacts(item)
        removed.push(item.sessionId)
      } catch (error) {
        failed.push({ sessionId: item.sessionId, error })
      }
    }
    if (removed.length > 0) {
      const removedSet = new Set(removed)
      this.manifest = {
        ...this.manifest,
        items: this.manifest.items.filter((entry) => !removedSet.has(entry.sessionId)),
      }
      await this.saveManifest()
    }
    return { removed, failed }
  }
}
