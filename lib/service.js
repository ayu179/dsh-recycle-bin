/**
 * DSH Host adapter for the recycle bin.
 *
 * The service combines the plain file-system store with DSH's workspace
 * registry, session persistence, and live-agent lifecycle. It serializes
 * every mutation, journals multi-step deletes, and schedules expiry sweeps.
 */

import { promises as fs } from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import {
  DAY_MS,
  RecycleBinError,
  RecycleBinStore,
  directoryStats,
  isRetentionDays,
  isValidSessionId,
  pathExists,
} from './recycle-bin.js'

const DEFAULT_DSH_HOME = path.join(os.homedir(), '.dsh')

async function isDirectory(target) {
  try {
    return (await fs.stat(target)).isDirectory()
  } catch {
    return false
  }
}

function effectMetaOf(candidate) {
  if (typeof candidate !== 'function') return undefined
  for (const symbol of Object.getOwnPropertySymbols(candidate)) {
    const value = candidate[symbol]
    if (value !== null && typeof value === 'object'
      && typeof value.label === 'string' && Array.isArray(value.children)) {
      return value
    }
  }
  return undefined
}

export class RecycleBinService {
  /**
   * @param {import('@deepseek-ai/cordis').Context} ctx - Host plugin context.
   * @param {{ dshHome?: string, rootDir?: string, now?: () => number }} [options]
   */
  constructor(ctx, options = {}) {
    this.ctx = ctx
    const dshHome = path.resolve(options.dshHome ?? process.env.DSH_HOME ?? DEFAULT_DSH_HOME)
    const rootDir = path.resolve(options.rootDir ?? path.join(dshHome, 'recycle-bin'))
    this.now = options.now ?? (() => Date.now())
    this.log = this.makeLogger(ctx)
    this.store = new RecycleBinStore({
      rootDir,
      sessionRoot: path.join(dshHome, 'sessions'),
      projectionCacheDir: path.join(dshHome, 'storages', 'session_projcache', 'sessions'),
      now: this.now,
    })
    this.tail = Promise.resolve()
    this.timer = undefined
    this.retryAt = 0
    this.disposed = false
  }

  makeLogger(ctx) {
    try {
      if (typeof ctx.logger === 'function') return ctx.logger('dsh-recycle-bin')
      if (ctx.logger !== undefined) return ctx.logger
    } catch {
      // Logging must never keep the plugin from loading.
    }
    return { info() {}, warn() {}, error() {} }
  }

  enqueue(operation) {
    const run = this.tail.then(operation)
    this.tail = run.then(() => {}, () => {})
    return run
  }

  async init() {
    await this.store.init()
    await this.enqueue(async () => {
      await this.recoverPending()
      await this.sweepExpiredStored()
    })
    this.rearmTimer()
  }

  dispose() {
    this.disposed = true
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
  }

  snapshotNow() {
    return this.store.snapshotNow()
  }

  async snapshot() {
    await this.tail
    return this.snapshotNow()
  }

  rearmTimer() {
    if (this.timer !== undefined) {
      clearTimeout(this.timer)
      this.timer = undefined
    }
    if (this.disposed) return
    const now = this.now()
    const deadlines = this.store.manifest.items
      .map((item) => item.expiresAt)
      .filter((value) => Number.isFinite(value) && value > now)
    if (this.retryAt > now) deadlines.push(this.retryAt)
    if (deadlines.length === 0) return
    const delay = Math.max(50, Math.min(Math.min(...deadlines) - now, 60_000))
    this.timer = setTimeout(() => {
      this.timer = undefined
      void this.enqueue(() => this.sweepExpiredStored())
        .catch((error) => { this.log.warn(`expiry sweep failed: ${String(error)}`) })
        .finally(() => { this.rearmTimer() })
    }, delay)
    this.timer.unref?.()
  }

  async sweepExpiredStored() {
    const result = await this.store.sweepExpired(this.now())
    if (result.removed.length > 0) {
      this.log.info(`expired ${result.removed.length} conversation(s) from the recycle bin`)
    }
    if (result.failed.length > 0) {
      this.retryAt = this.now() + 30_000
      for (const failure of result.failed) {
        this.log.warn(`could not remove expired conversation ${failure.sessionId}: ${String(failure.error)}`)
      }
    } else {
      this.retryAt = 0
    }
    return result
  }

  async readActivity(sessionId) {
    try {
      return await this.ctx.waterfall(
        'workspace/session-activity',
        { sessionId },
        () => Promise.resolve([]),
      )
    } catch (error) {
      this.log.warn(`activity check failed for ${sessionId}: ${String(error)}`)
      throw new RecycleBinError('activity_check_failed', 'Could not check whether this conversation is active.', 500)
    }
  }

  async readTitle(sessionId) {
    try {
      const snapshot = await this.ctx.sessionQuery.readTitle(sessionId)
      const title = snapshot?.title
      return typeof title === 'string' && title.trim().length > 0 ? title.trim() : null
    } catch (error) {
      this.log.warn(`could not read the title for ${sessionId}: ${String(error)}`)
      return null
    }
  }

  async readExistingSnapshot(sessionId) {
    let snapshot
    try {
      snapshot = await this.ctx.sessionPersistence.stat(sessionId)
    } catch (error) {
      this.log.warn(`session stat failed for ${sessionId}: ${String(error)}`)
      throw new RecycleBinError('stat_failed', 'Could not inspect the stored conversation.', 500)
    }
    if (snapshot !== undefined) return snapshot
    const live = this.ctx.sessions.get(sessionId)
    if (live !== undefined) return { header: live.header }
    const agent = this.ctx.agents.get(sessionId)
    if (agent !== undefined) return { header: agent.session.header }
    return undefined
  }

  assertDeletable(header) {
    if (header.origin === 'subagent' || header.origin === 'side') {
      throw new RecycleBinError('not_deletable', 'Only ordinary conversations can be moved to the recycle bin.', 409)
    }
  }

  /**
   * Retire one idle live agent through the exact lifecycle effect that the
   * installed AgentLoop created for it. Running work is refused before this
   * method is called; a missing lifecycle hook fails closed so logs are never
   * moved while a writer is still alive.
   */
  async retireLiveAgent(sessionId) {
    const agent = this.ctx.agents.get(sessionId)
    if (agent === undefined) {
      if (this.ctx.sessions.get(sessionId) !== undefined) {
        throw new RecycleBinError(
          'live_teardown_unavailable',
          'This conversation is still attached in the current session. Restart DeepSeek Harness and try again.',
          409,
        )
      }
      return
    }
    if (agent.status === 'running') {
      throw new RecycleBinError('session_active', 'This conversation is still running.', 409, { kinds: ['turn'] })
    }
    const loop = this.ctx.get('agentLoop')
    // Cordis returns a caller-bound traceable proxy whose `.ctx` is this
    // plugin's Context. Read the raw service's own `ctx` descriptor to reach
    // the AgentLoop fiber that owns the live agent lifecycle effects.
    const loopCtx = loop === undefined ? undefined : Object.getOwnPropertyDescriptor(loop, 'ctx')?.value
    const fiber = loopCtx?.fiber
    const disposables = fiber?._disposables
    let target
    if (disposables !== undefined) {
      for (const candidate of Array.from(disposables)) {
        const meta = effectMetaOf(candidate)
        if (meta?.label === `agentLoop.scope(${sessionId})`) {
          target = candidate
          break
        }
      }
    }
    if (target === undefined) {
      this.log.warn(`no agentLoop.scope lifecycle effect found for ${sessionId}`)
      throw new RecycleBinError(
        'live_teardown_unavailable',
        'This conversation cannot be detached safely in the running app. Restart DeepSeek Harness and try again.',
        409,
      )
    }
    try {
      await target()
    } catch (error) {
      this.log.warn(`teardown failed for ${sessionId}: ${String(error)}`)
      throw new RecycleBinError('teardown_failed', 'The active conversation could not be closed before deletion.', 500)
    }
    if (this.ctx.agents.get(sessionId) !== undefined || this.ctx.sessions.get(sessionId) !== undefined) {
      this.log.warn(`live lifecycle remained registered after teardown for ${sessionId}`)
      throw new RecycleBinError('teardown_failed', 'The active conversation could not be closed before deletion.', 500)
    }
  }

  safeEmit(event, ...args) {
    try {
      this.ctx.emit(event, ...args)
    } catch (error) {
      this.log.warn(`could not emit ${event}: ${String(error)}`)
    }
  }

  async emitSessionAdded(sessionId) {
    try {
      if (typeof this.ctx.sessionController?.list !== 'function') return
      const signal = AbortSignal.timeout(15_000)
      const value = await this.ctx.sessionController.list({}, signal)
      const summary = value?.items?.find((entry) => entry.sessionId === sessionId)
      if (summary !== undefined) this.safeEmit('api-session/added', summary)
    } catch (error) {
      // A reload still discovers the restored log if an incremental notice failed.
      this.log.warn(`could not announce restored session ${sessionId}: ${String(error)}`)
    }
  }

  findWorkspaceFor(item) {
    const registry = this.ctx.workspaceRegistry
    const byId = item.workspaceId === null ? undefined : registry.get(item.workspaceId)
    if (byId !== undefined) return byId
    return registry.list().find((workspace) => workspace.sessionIds.includes(item.sessionId))
  }

  /** Undo the DSH-visible membership/pin/archive state of a trashed session. */
  async clearWorkspaceState(item) {
    const registry = this.ctx.workspaceRegistry
    const sessionId = item.sessionId
    if (registry.archivedSessionIds.includes(sessionId)) {
      await registry.unarchiveSession(sessionId)
    }
    if (registry.pinnedSessionIds.includes(sessionId)) {
      await registry.unpinSession(sessionId)
    }
    const workspace = this.findWorkspaceFor(item)
    if (workspace !== undefined && workspace.sessionIds.includes(sessionId)) {
      await workspace.detachSession(sessionId)
    }
  }

  /**
   * Put a restored session back into its original workspace and position,
   * recreating the workspace record when only the folder still exists.
   * @returns {{workspaceTitle: string | null, ungrouped: boolean, folderMissing: boolean}}
   */
  async restoreWorkspaceState(item) {
    const registry = this.ctx.workspaceRegistry
    const sessionId = item.sessionId
    if (item.workspaceId === null && item.workspacePath === null) {
      return { workspaceTitle: null, ungrouped: true, folderMissing: false }
    }
    let workspace = item.workspaceId === null ? undefined : registry.get(item.workspaceId)
    if (workspace === undefined && item.workspacePath !== null) {
      try {
        workspace = await registry.resolveByPath(item.workspacePath)
      } catch {
        workspace = undefined
      }
      if (workspace === undefined && await isDirectory(item.workspacePath)) {
        workspace = await registry.create(item.workspacePath, item.workspaceTitle ?? undefined)
      }
    }
    if (workspace === undefined) {
      return { workspaceTitle: item.workspaceTitle, ungrouped: true, folderMissing: true }
    }

    try {
      if (!workspace.sessionIds.includes(sessionId)) {
        await workspace.attachSession(sessionId)
      }
      const current = [...workspace.sessionIds]
      const anchor = item.afterSessionIds.find(
        (candidate) => candidate !== sessionId && current.includes(candidate),
      )
      if (anchor !== undefined) {
        await workspace.insertSessionBefore(sessionId, anchor)
      } else if (item.originalIndex === 0) {
        // attachSession prepended the restored member; it already leads.
      } else if (current.length > 1) {
        await workspace.insertSessionBefore(sessionId, undefined)
      }
      if (item.wasArchived) {
        await registry.archiveSession(sessionId)
      } else if (item.wasPinned) {
        await registry.pinSession(sessionId)
      }
    } catch (error) {
      this.log.warn(`could not reattach ${sessionId} to workspace ${workspace.id}: ${String(error)}`)
      await this.clearWorkspaceState(item).catch(() => {})
      throw new RecycleBinError('restore_failed', 'The conversation logs were restored, but the original folder could not be updated.', 500)
    }
    return { workspaceTitle: workspace.title, ungrouped: false, folderMissing: false }
  }

  /**
   * Delete one ordinary conversation by moving its entire JSONL session
   * directory into the plugin-owned bin. Returns the updated public snapshot.
   */
  async deleteSession(sessionId) {
    if (!isValidSessionId(sessionId)) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    return this.enqueue(async () => {
      if (this.store.find(sessionId) !== undefined) {
        throw new RecycleBinError('already_in_bin', 'This conversation is already in the recycle bin.', 409)
      }
      const initial = await this.readExistingSnapshot(sessionId)
      if (initial === undefined) {
        throw new RecycleBinError('session_not_found', 'This conversation no longer exists.', 404)
      }
      this.assertDeletable(initial.header)

      const activity = await this.readActivity(sessionId)
      const agent = this.ctx.agents.get(sessionId)
      if (activity.length > 0 || agent?.status === 'running') {
        throw new RecycleBinError(
          'session_active',
          'Stop the running task before moving this conversation to the recycle bin.',
          409,
          { kinds: [...new Set(activity.map((entry) => String(entry.kind)))] },
        )
      }

      const title = await this.readTitle(sessionId)
      if (agent !== undefined || this.ctx.sessions.get(sessionId) !== undefined) {
        await this.retireLiveAgent(sessionId)
      }

      const snapshot = await this.ctx.sessionPersistence.stat(sessionId)
      if (snapshot === undefined) {
        throw new RecycleBinError('session_not_found', 'This conversation no longer exists.', 404)
      }
      const location = snapshot.location
      if (location === undefined || location.kind !== 'jsonl' || typeof location.path !== 'string') {
        throw new RecycleBinError(
          'unsupported_storage',
          'This conversation is not stored in the JSONL session format, so it cannot be moved safely.',
          409,
        )
      }
      const sourceDir = path.dirname(path.resolve(location.path))
      if (!(await pathExists(sourceDir))) {
        throw new RecycleBinError('session_not_found', 'The conversation data could not be found on disk.', 404)
      }

      let stats = { sizeBytes: 0, fileCount: 0 }
      try {
        stats = await directoryStats(sourceDir)
      } catch (error) {
        this.log.warn(`could not measure ${sessionId}: ${String(error)}`)
        stats = { sizeBytes: snapshot.sizeBytes ?? 0, fileCount: 0 }
      }

      const registry = this.ctx.workspaceRegistry
      const workspace = registry.list().find((candidate) => candidate.sessionIds.includes(sessionId))
      const order = workspace === undefined ? [] : [...workspace.sessionIds]
      const index = order.indexOf(sessionId)
      const deletedAt = this.now()
      const retentionDays = this.store.manifest.retentionDays
      const item = {
        sessionId,
        title,
        cwd: typeof snapshot.header.cwd === 'string' ? snapshot.header.cwd : null,
        workspaceId: workspace === undefined ? null : String(workspace.id),
        workspacePath: workspace === undefined ? null : workspace.path,
        workspaceTitle: workspace === undefined ? null : workspace.title,
        originalIndex: index < 0 ? 0 : index,
        afterSessionIds: index < 0 ? [] : order.slice(index + 1),
        wasArchived: registry.archivedSessionIds.includes(sessionId),
        wasPinned: registry.pinnedSessionIds.includes(sessionId),
        deletedAt,
        expiresAt: deletedAt + retentionDays * DAY_MS,
        sourceDir,
        sizeBytes: stats.sizeBytes,
        fileCount: stats.fileCount,
      }

      await this.store.writePending(item, 'moving')
      try {
        await this.store.moveItemToBin(item)
      } catch (error) {
        await this.store.removePending(sessionId).catch(() => {})
        this.log.error(`could not move ${sessionId} into the recycle bin: ${String(error)}`)
        throw new RecycleBinError('move_failed', 'The conversation could not be moved to the recycle bin.', 500)
      }

      try {
        await this.store.writePending(item, 'moved')
        await this.clearWorkspaceState(item)
        this.store.manifest = {
          ...this.store.manifest,
          items: [item, ...this.store.manifest.items.filter((entry) => entry.sessionId !== sessionId)],
        }
        await this.store.saveManifest()
        await this.store.removePending(sessionId).catch(() => {})
      } catch (error) {
        this.log.error(`finalizing recycle-bin delete failed for ${sessionId}: ${String(error)}`)
        try {
          await this.rollbackDelete(item)
        } catch (rollbackError) {
          this.log.error(`rollback after a failed delete also failed for ${sessionId}: ${String(rollbackError)}`)
          throw new RecycleBinError('rollback_failed', 'The conversation was moved, but its folder state could not be finalized. Restart DeepSeek Harness to recover.', 500)
        }
        throw new RecycleBinError('move_failed', 'The conversation could not be moved to the recycle bin. Nothing was changed.', 500)
      }

      this.safeEmit('api-session/removed', sessionId)
      this.rearmTimer()
      return { snapshot: this.snapshotNow(), removedSessionId: sessionId }
    })
  }

  async rollbackDelete(item) {
    const destination = this.store.itemDir(item.sessionId)
    if (await pathExists(destination) && !(await pathExists(item.sourceDir))) {
      await this.store.moveItemBack(item)
    }
    await this.restoreWorkspaceState(item)
    if (this.store.find(item.sessionId) !== undefined) {
      this.store.manifest = {
        ...this.store.manifest,
        items: this.store.manifest.items.filter((entry) => entry.sessionId !== item.sessionId),
      }
      await this.store.saveManifest()
    }
    await this.store.removePending(item.sessionId).catch(() => {})
    this.rearmTimer()
    await this.emitSessionAdded(item.sessionId)
  }

  /**
   * Restore one conversation's complete log directory to its original
   * location, then restore its workspace membership, order, pin, and archive
   * state. The manifest entry disappears only after all of that succeeds.
   */
  async restoreSession(sessionId) {
    if (!isValidSessionId(sessionId)) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    return this.enqueue(async () => {
      const item = this.store.find(sessionId)
      if (item === undefined) {
        throw new RecycleBinError('item_not_found', 'That conversation is no longer in the recycle bin.', 404)
      }
      if (!(await pathExists(this.store.itemDir(sessionId)))) {
        throw new RecycleBinError('item_data_missing', 'The stored data for this recycle-bin item is missing.', 500)
      }
      if (await pathExists(item.sourceDir)) {
        throw new RecycleBinError('restore_conflict', 'The original folder already contains data for this conversation. It was not overwritten.', 409)
      }
      try {
        await this.store.moveItemBack(item)
      } catch (error) {
        this.log.error(`could not restore ${sessionId} from the recycle bin: ${String(error)}`)
        if (error instanceof RecycleBinError) throw error
        throw new RecycleBinError('restore_failed', 'The conversation data could not be moved back to its original folder.', 500)
      }

      let workspaceResult
      try {
        workspaceResult = await this.restoreWorkspaceState(item)
        this.store.manifest = {
          ...this.store.manifest,
          items: this.store.manifest.items.filter((entry) => entry.sessionId !== sessionId),
        }
        await this.store.saveManifest()
      } catch (error) {
        this.log.error(`restore failed for ${sessionId}: ${String(error)}`)
        await this.rollbackRestore(item).catch((rollbackError) => {
          this.log.error(`rollback of a failed restore also failed for ${sessionId}: ${String(rollbackError)}`)
        })
        if (error instanceof RecycleBinError) throw error
        throw new RecycleBinError('restore_failed', 'The conversation could not be restored.', 500)
      }

      this.rearmTimer()
      await this.emitSessionAdded(sessionId)
      return {
        snapshot: this.snapshotNow(),
        restoredSessionId: sessionId,
        workspaceTitle: workspaceResult.workspaceTitle,
        ungrouped: workspaceResult.ungrouped,
        folderMissing: workspaceResult.folderMissing,
      }
    })
  }

  async rollbackRestore(item) {
    await this.clearWorkspaceState(item).catch(() => {})
    const destination = this.store.itemDir(item.sessionId)
    if (await pathExists(item.sourceDir) && !(await pathExists(destination))) {
      await this.store.moveItemToBin(item)
    }
    if (this.store.find(item.sessionId) === undefined) {
      this.store.manifest = {
        ...this.store.manifest,
        items: [item, ...this.store.manifest.items],
      }
      await this.store.saveManifest()
    }
  }

  async setRetention(days) {
    if (!isRetentionDays(days)) {
      throw new RecycleBinError('invalid_retention', 'Retention must be 14 or 30 days.', 400)
    }
    return this.enqueue(async () => {
      try {
        await this.store.setRetention(days)
      } catch (error) {
        this.log.error(`saving retention failed: ${String(error)}`)
        throw new RecycleBinError('retention_save_failed', 'The retention setting could not be saved.', 500)
      }
      const expired = await this.sweepExpiredStored()
      this.rearmTimer()
      return { snapshot: this.snapshotNow(), expiredCount: expired.removed.length }
    })
  }

  async purgeSession(sessionId) {
    if (!isValidSessionId(sessionId)) {
      throw new RecycleBinError('invalid_request', 'The conversation id is invalid.', 400)
    }
    return this.enqueue(async () => {
      let item
      try {
        item = await this.store.purgeEntry(sessionId)
      } catch (error) {
        if (error instanceof RecycleBinError) throw error
        this.log.error(`could not permanently delete ${sessionId}: ${String(error)}`)
        throw new RecycleBinError('purge_failed', 'The conversation could not be permanently deleted. Please try again.', 500)
      }
      this.rearmTimer()
      return { snapshot: this.snapshotNow(), purgedSessionId: sessionId, title: item.title }
    })
  }

  async finishRecoveredDelete(item) {
    if (this.store.find(item.sessionId) === undefined) {
      this.store.manifest = {
        ...this.store.manifest,
        items: [item, ...this.store.manifest.items],
      }
    }
    await this.clearWorkspaceState(item)
    await this.store.saveManifest()
    await this.store.removePending(item.sessionId).catch(() => {})
  }

  async recoverPending() {
    const entries = await this.store.readPending()
    for (const entry of entries) {
      if (entry.error !== undefined) {
        this.log.warn(`ignoring unreadable pending journal ${entry.file}: ${String(entry.error)}`)
        continue
      }
      const item = entry.item
      try {
        const sourceExists = await pathExists(path.resolve(item.sourceDir))
        const binDir = this.store.itemDir(item.sessionId)
        const binExists = await pathExists(binDir)
        if (sourceExists && !binExists) {
          // The move never happened; the original conversation is intact.
          await this.store.removePending(item.sessionId)
          continue
        }
        if (!sourceExists && binExists) {
          // The move happened. Finish exposing the item and removing it from its folder.
          await this.finishRecoveredDelete(item)
          continue
        }
        this.log.warn(`pending delete ${item.sessionId} is ambiguous (source=${sourceExists}, bin=${binExists}); left untouched`)
      } catch (error) {
        this.log.warn(`pending delete recovery failed for ${item.sessionId}: ${String(error)}`)
      }
    }
  }
}
