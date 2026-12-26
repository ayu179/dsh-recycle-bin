window.__ModuleLoader__.load({
  id: 'dsh-recycle-bin',
  factory(require) {
    const React = require('react')
    const h = React.createElement
    const { useEffect, useRef, useState, useSyncExternalStore } = React

    const PACKAGE = 'dsh-recycle-bin'
    const NS = 'dsh-recycle-bin'
    const PANEL_ID = 'dsh-recycle-bin'
    const ICON_KEY = 'dsh-recycle-bin.trash'
    const API = './api/dsh-recycle-bin/v1'

    const en = {
      sidebarLabel: 'Recycle Bin',
      sidebarTitle: 'Open Recycle Bin',
      sidebarAriaOne: 'Recycle Bin, 1 item',
      sidebarAria: 'Recycle Bin, {count} items',
      sidebarAriaEmpty: 'Recycle Bin, empty',
      pageTitle: 'Recycle Bin',
      pageSubtitle: 'Deleted conversations stay here until their retention period ends.',
      retentionTitle: 'Retention period',
      retentionDescription: 'Applies to every deleted conversation. Items are permanently removed after the selected period.',
      retentionDays: '{days} days',
      retentionSaved: 'Retention set to {days} days.',
      retentionSavedExpired: 'Retention set to {days} days. {count} expired conversation(s) were permanently deleted.',
      retentionShortenOne: 'Switching to {days} days will immediately and permanently delete 1 conversation that has already been in Recycle Bin for more than {days} days. This cannot be undone.',
      retentionShortenMany: 'Switching to {days} days will immediately and permanently delete {count} conversations that have already been in Recycle Bin for more than {days} days. This cannot be undone.',
      retentionShortenConfirmAction: 'Switch and delete permanently',
      retentionSaving: 'Saving…',
      deletedSection: 'Deleted conversations',
      itemCountOne: '{count} conversation',
      itemCountMany: '{count} conversations',
      untitled: 'Untitled conversation',
      ungrouped: 'Ungrouped',
      statusArchived: 'Archived',
      statusPinned: 'Pinned',
      remainingDayOne: '1 day left',
      remainingDays: '{days} days left',
      remainingHourOne: '1 hour left',
      remainingHours: '{hours} hours left',
      remainingMinutes: '{minutes} minutes left',
      expiringSoon: 'Expires soon',
      deletedAt: 'Deleted',
      autoDeleteAt: 'Auto-delete',
      size: 'Size',
      originalFolderAria: 'Original folder: {path}',
      restore: 'Restore to original folder',
      restoreToPath: 'Restore to {path}',
      purge: 'Delete forever',
      purgeConfirmTitle: 'Permanently delete this conversation? This cannot be undone.',
      purgeConfirm: 'Delete permanently',
      cancel: 'Cancel',
      restoring: 'Restoring…',
      purging: 'Deleting…',
      loading: 'Loading Recycle Bin…',
      loadFailedTitle: 'Could not load Recycle Bin',
      loadFailedHint: 'Check the connection and try again.',
      retry: 'Retry',
      refreshFailed: 'Could not refresh Recycle Bin. Showing the last loaded state.',
      emptyTitle: 'Recycle Bin is empty',
      emptyHint: 'Open the ⋯ menu on a conversation in the sidebar and choose “Delete conversation” to move it here.',
      backToConversations: 'Back to conversations',
      hint: 'Items here are hidden from your workspaces. Retention starts when a conversation is deleted; restoring returns it to its original folder and position.',
      restored: 'Restored to “{folder}”.',
      restoredUngrouped: 'Conversation restored, but its original folder no longer exists. It is now ungrouped.',
      restoredUngroupedOriginal: 'Conversation restored to Ungrouped, where it was before deletion.',
      restoredArchived: 'Restored to “{folder}”. It remains archived, as it was before deletion.',
      purged: 'Conversation permanently deleted.',
      deleteMenuLabel: 'Delete conversation',
      deleteFailureLabel: 'Could not move the conversation to Recycle Bin.',
      deletedToast: 'Moved to Recycle Bin',
      openBin: 'Open Recycle Bin',
      openBinFailed: 'Could not open Recycle Bin.',
      'error.sessionActive': 'This conversation is still running or has active tasks. Stop them first, then delete it.',
      'error.alreadyInBin': 'This conversation is already in Recycle Bin.',
      'error.sessionNotFound': 'This conversation no longer exists.',
      'error.notDeletable': 'Only ordinary conversations can be deleted.',
      'error.liveTeardownUnavailable': 'This open conversation cannot be detached safely right now. Restart DeepSeek Harness and try again.',
      'error.teardownFailed': 'The open conversation could not be closed before deletion. Nothing was moved.',
      'error.unsupportedStorage': 'This conversation uses an unsupported storage format.',
      'error.moveFailed': 'The conversation could not be moved to Recycle Bin. Nothing was changed.',
      'error.itemNotFound': 'This conversation is no longer in Recycle Bin.',
      'error.itemDataMissing': 'The stored data for this Recycle Bin item is missing.',
      'error.restoreConflict': 'The original folder already contains data for this conversation. Nothing was overwritten.',
      'error.restoreFailed': 'The conversation could not be restored.',
      'error.purgeFailed': 'The conversation could not be permanently deleted. Please try again.',
      'error.invalidRetention': 'Retention must be 14 or 30 days.',
      'error.retentionSaveFailed': 'The retention period could not be saved.',
      'error.rollbackFailed': 'The conversation was moved, but its folder state could not be finalized. Restart DeepSeek Harness to recover.',
      'error.activityCheckFailed': 'Could not check whether this conversation is active. Please try again.',
      'error.statFailed': 'Could not inspect the stored conversation.',
      'error.invalidRequest': 'The request was not valid.',
      'error.network': 'The connection to DeepSeek Harness failed. Please try again.',
      'error.unknown': 'Something went wrong. Please try again.',
    }

    const zh = {
      sidebarLabel: '回收站',
      sidebarTitle: '打开回收站',
      sidebarAriaOne: '回收站，1 个对话',
      sidebarAria: '回收站，{count} 个对话',
      sidebarAriaEmpty: '回收站，空',
      pageTitle: '回收站',
      pageSubtitle: '已删除的对话会保留在这里，直到保留期结束。',
      retentionTitle: '保留时间',
      retentionDescription: '应用于回收站内的全部对话。超过所选时间后，对话会被自动永久删除。',
      retentionDays: '{days} 天',
      retentionSaved: '保留时间已设为 {days} 天。',
      retentionSavedExpired: '保留时间已设为 {days} 天，已自动永久删除 {count} 个到期对话。',
      retentionShortenOne: '切换为 {days} 天后，将立即永久删除 1 个已在回收站中超过 {days} 天的对话，且无法恢复。',
      retentionShortenMany: '切换为 {days} 天后，将立即永久删除 {count} 个已在回收站中超过 {days} 天的对话，且无法恢复。',
      retentionShortenConfirmAction: '切换并永久删除',
      retentionSaving: '正在保存…',
      deletedSection: '已删除的对话',
      itemCountOne: '{count} 个对话',
      itemCountMany: '{count} 个对话',
      untitled: '未命名对话',
      ungrouped: '未分组',
      statusArchived: '归档',
      statusPinned: '置顶',
      remainingDayOne: '剩余 1 天',
      remainingDays: '剩余 {days} 天',
      remainingHourOne: '剩余 1 小时',
      remainingHours: '剩余 {hours} 小时',
      remainingMinutes: '剩余 {minutes} 分钟',
      expiringSoon: '即将删除',
      deletedAt: '删除时间',
      autoDeleteAt: '自动删除',
      size: '占用空间',
      originalFolderAria: '原文件夹：{path}',
      restore: '恢复到原文件夹',
      restoreToPath: '恢复到 {path}',
      purge: '永久删除',
      purgeConfirmTitle: '永久删除后将无法恢复，确定继续吗？',
      purgeConfirm: '确认永久删除',
      cancel: '取消',
      restoring: '正在恢复…',
      purging: '正在删除…',
      loading: '正在加载回收站…',
      loadFailedTitle: '无法加载回收站',
      loadFailedHint: '请检查连接后重试。',
      retry: '重试',
      refreshFailed: '无法刷新回收站，当前显示的是上次加载的状态。',
      emptyTitle: '回收站是空的',
      emptyHint: '在左侧对话的「⋯」菜单中选择「删除对话」，即可移到这里。',
      backToConversations: '返回对话',
      hint: '回收站中的对话不会出现在工作区里。保留时间从删除时开始计算；恢复后会回到原来的文件夹和位置。',
      restored: '已恢复到「{folder}」。',
      restoredUngrouped: '对话已恢复，但原文件夹已不存在，现已放入未分组。',
      restoredUngroupedOriginal: '对话已恢复，仍位于未分组。',
      restoredArchived: '已恢复到「{folder}」，并保持删除前的归档状态。',
      purged: '对话已永久删除。',
      deleteMenuLabel: '删除对话',
      deleteFailureLabel: '无法将该对话移入回收站。',
      deletedToast: '已移入回收站',
      openBin: '打开回收站',
      openBinFailed: '无法打开回收站。',
      'error.sessionActive': '该对话仍在运行或有进行中的任务。请先停止任务，再将其移入回收站。',
      'error.alreadyInBin': '该对话已经在回收站中。',
      'error.sessionNotFound': '该对话已不存在。',
      'error.notDeletable': '只能删除普通对话。',
      'error.liveTeardownUnavailable': '当前无法安全关闭这个已打开的对话。请重新启动 DeepSeek Harness 后再试。',
      'error.teardownFailed': '删除前无法关闭已打开的对话，因此没有移动任何数据。',
      'error.unsupportedStorage': '该对话使用了暂不支持的存储格式。',
      'error.moveFailed': '无法将该对话移入回收站，未做任何更改。',
      'error.itemNotFound': '该对话已不在回收站中。',
      'error.itemDataMissing': '回收站中该项的对话数据缺失。',
      'error.restoreConflict': '原文件夹中已存在该对话的数据，未覆盖任何内容。',
      'error.restoreFailed': '无法恢复该对话。',
      'error.purgeFailed': '无法永久删除该对话，请重试。',
      'error.invalidRetention': '保留时间只能是 14 天或 30 天。',
      'error.retentionSaveFailed': '无法保存保留时间设置。',
      'error.rollbackFailed': '对话已移动，但无法完成原文件夹状态更新。请重新启动 DeepSeek Harness 以恢复。',
      'error.activityCheckFailed': '无法检查该对话是否仍在活动，请重试。',
      'error.statFailed': '无法检查已存储的对话。',
      'error.invalidRequest': '请求无效。',
      'error.network': '与 DeepSeek Harness 的连接失败，请重试。',
      'error.unknown': '出了点问题，请重试。',
    }

    const ERROR_KEYS = {
      session_active: 'error.sessionActive',
      already_in_bin: 'error.alreadyInBin',
      session_not_found: 'error.sessionNotFound',
      not_deletable: 'error.notDeletable',
      live_teardown_unavailable: 'error.liveTeardownUnavailable',
      teardown_failed: 'error.teardownFailed',
      unsupported_storage: 'error.unsupportedStorage',
      move_failed: 'error.moveFailed',
      item_not_found: 'error.itemNotFound',
      item_data_missing: 'error.itemDataMissing',
      restore_conflict: 'error.restoreConflict',
      restore_failed: 'error.restoreFailed',
      purge_failed: 'error.purgeFailed',
      invalid_retention: 'error.invalidRetention',
      retention_save_failed: 'error.retentionSaveFailed',
      rollback_failed: 'error.rollbackFailed',
      activity_check_failed: 'error.activityCheckFailed',
      stat_failed: 'error.statFailed',
      invalid_request: 'error.invalidRequest',
      network: 'error.network',
    }

    const CSS = [
      '.dshRecycleBin_footerButton{position:relative;box-sizing:border-box;display:flex;align-items:center;gap:8px;width:100%;height:36px;margin:0;padding:0 12px;border:0;border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:14px;line-height:20px;text-align:left;cursor:pointer;transition:background-color .12s ease}',
      '.dshRecycleBin_footerButton:hover{background:color-mix(in srgb,var(--dsw-alias-label-primary) 7%,transparent)}',
      '.dshRecycleBin_footerButton[data-active="true"]{background:color-mix(in srgb,var(--dsw-alias-label-primary) 9%,transparent);font-weight:500}',
      '.dshRecycleBin_footerButton[data-rail="true"]{width:36px;height:36px;padding:0;justify-content:center;margin:0 auto}',
      '.dshRecycleBin_footerButton:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:-2px}',
      '.dshRecycleBin_footerIcon{display:inline-flex;flex:none;align-items:center;justify-content:center}',
      '.dshRecycleBin_footerLabel{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dshRecycleBin_footerBadge{box-sizing:border-box;flex:none;display:inline-flex;align-items:center;justify-content:center;min-width:20px;height:18px;padding:0 6px;border-radius:999px;background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-size:11px;font-weight:650;line-height:18px;font-variant-numeric:tabular-nums}',
      '.dshRecycleBin_footerButton[data-rail="true"] .dshRecycleBin_footerBadge{position:absolute;top:2px;right:1px;min-width:16px;height:16px;padding:0 4px;font-size:10px;line-height:16px;box-shadow:0 0 0 2px var(--dsw-specific-sidebar-fill)}',
      '.dshRecycleBin_page{box-sizing:border-box;width:100%;height:100%;overflow-y:auto;background:var(--dsw-alias-bg-base);color:var(--dsw-alias-label-primary);font-family:inherit}',
      '.dshRecycleBin_inner{box-sizing:border-box;width:min(100%,920px);margin:0 auto;padding:calc(var(--dsh-frame-top-clearance,0px) + 28px) 32px 56px}',
      '.dshRecycleBin_header{display:flex;align-items:flex-start;justify-content:space-between;gap:24px;margin-bottom:26px}',
      '.dshRecycleBin_hero{display:flex;align-items:center;gap:14px;min-width:0}',
      '.dshRecycleBin_heroIcon{box-sizing:border-box;display:grid;place-items:center;flex:none;width:46px;height:46px;border-radius:13px;border:1px solid color-mix(in srgb,var(--dsw-alias-brand-primary) 20%,var(--dsw-alias-border-l1));background:color-mix(in srgb,var(--dsw-alias-brand-primary) 8%,var(--dsw-alias-bg-layer-1));color:var(--dsw-alias-label-primary)}',
      '.dshRecycleBin_title{margin:0;font-size:26px;line-height:34px;font-weight:600;letter-spacing:-.02em}',
      '.dshRecycleBin_title:focus{outline:none}',
      '.dshRecycleBin_subtitle{margin:4px 0 0;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}',
      '.dshRecycleBin_countChip{flex:none;box-sizing:border-box;display:inline-flex;align-items:center;height:26px;margin-top:6px;padding:0 10px;border:1px solid var(--dsw-alias-border-l2);border-radius:999px;background:var(--dsw-alias-bg-layer-1);color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;white-space:nowrap}',
      '.dshRecycleBin_retentionCard{box-sizing:border-box;display:flex;align-items:center;justify-content:space-between;gap:18px 24px;flex-wrap:wrap;margin-bottom:22px;padding:16px 18px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 2.5%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_retentionCopy{flex:1 1 320px;min-width:0}',
      '.dshRecycleBin_sectionTitle{margin:0;font-size:14px;line-height:20px;font-weight:600}',
      '.dshRecycleBin_retentionText{margin:3px 0 0;color:var(--dsw-alias-label-secondary);font-size:12.5px;line-height:19px}',
      '.dshRecycleBin_retentionFieldset{flex:none;margin:0;padding:0;border:0;min-inline-size:0}',
      '.dshRecycleBin_retentionSaving{margin:5px 2px 0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;text-align:right}',
      '.dshRecycleBin_retentionConfirm{box-sizing:border-box;flex:1 0 100%;display:flex;align-items:center;gap:10px;flex-wrap:wrap;padding:11px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 32%,transparent);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,transparent)}',
      '.dshRecycleBin_retentionConfirmIcon{display:inline-flex;flex:none;align-self:flex-start;margin-top:2px;color:var(--dsw-alias-state-error-primary)}',
      '.dshRecycleBin_retentionConfirmText{flex:1 1 300px;margin:0;color:var(--dsw-alias-label-primary);font-size:12.5px;line-height:19px}',
      '.dshRecycleBin_retentionConfirmActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}',
      '.dshRecycleBin_segmented{box-sizing:border-box;display:inline-flex;gap:2px;padding:3px;border:1px solid var(--dsw-alias-border-l2);border-radius:10px;background:var(--dsw-alias-bg-overlay)}',
      'body[data-ds-dark-theme] .dshRecycleBin_segmented{background:var(--dsw-alias-bg-layer-2);border-color:var(--dsw-alias-border-l1)}',
      '.dshRecycleBin_segment{position:relative;box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;min-width:70px;height:30px;padding:0 12px;border-radius:8px;color:var(--dsw-alias-label-secondary);font-size:13px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;user-select:none;transition:background-color .15s ease,color .15s ease}',
      '.dshRecycleBin_segment:hover{color:var(--dsw-alias-label-primary)}',
      '.dshRecycleBin_segment:has(.dshRecycleBin_radio:checked){color:var(--dsw-alias-label-primary);background:var(--dsw-alias-bg-base);font-weight:600}',
      '.dshRecycleBin_segment:has(.dshRecycleBin_radio:focus-visible){outline:2px solid var(--dsw-alias-brand-primary);outline-offset:1px}',
      '.dshRecycleBin_segment:has(.dshRecycleBin_radio:disabled){cursor:default;opacity:.6}',
      '.dshRecycleBin_radio{position:absolute;inset:0;box-sizing:border-box;width:100%;height:100%;margin:0;padding:0;opacity:0;cursor:pointer}',
      '.dshRecycleBin_radio:disabled{cursor:default}',
      '.dshRecycleBin_notice{box-sizing:border-box;display:flex;align-items:flex-start;gap:9px;margin:0 0 16px;padding:11px 13px;border:1px solid var(--dsw-alias-border-l2);border-radius:11px;background:var(--dsw-alias-bg-layer-1);font-size:13px;line-height:19px;color:var(--dsw-alias-label-primary)}',
      '.dshRecycleBin_notice:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dshRecycleBin_notice[data-tone="success"]{border-color:color-mix(in srgb,var(--dsw-alias-state-success-primary) 34%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-success-primary) 8%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_notice[data-tone="warning"]{border-color:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 36%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 8%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_notice[data-tone="error"]{border-color:color-mix(in srgb,var(--dsw-alias-state-error-primary) 36%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 8%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_noticeIcon{display:inline-flex;flex:none;margin-top:1px}',
      '.dshRecycleBin_notice[data-tone="success"] .dshRecycleBin_noticeIcon{color:var(--dsw-alias-state-success-primary)}',
      '.dshRecycleBin_notice[data-tone="warning"] .dshRecycleBin_noticeIcon{color:var(--dsw-alias-state-warn-primary)}',
      '.dshRecycleBin_notice[data-tone="error"] .dshRecycleBin_noticeIcon{color:var(--dsw-alias-state-error-primary)}',
      '.dshRecycleBin_listHeader{display:flex;align-items:baseline;gap:9px;margin:0 2px 10px}',
      '.dshRecycleBin_listCount{color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}',
      '.dshRecycleBin_list{display:flex;flex-direction:column;gap:10px;margin:0;padding:0;list-style:none}',
      '.dshRecycleBin_item{box-sizing:border-box;min-width:0;padding:16px 18px 14px;border:1px solid var(--dsw-alias-border-l2);border-radius:14px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 2.5%,var(--dsw-alias-bg-layer-1));transition:border-color .15s ease}',
      '.dshRecycleBin_item:hover{border-color:color-mix(in srgb,var(--dsw-alias-label-secondary) 42%,transparent)}',
      '.dshRecycleBin_itemTop{display:flex;align-items:flex-start;gap:11px;min-width:0}',
      '.dshRecycleBin_itemGlyph{box-sizing:border-box;display:grid;place-items:center;flex:none;width:32px;height:32px;margin-top:1px;border:1px solid var(--dsw-alias-border-l1);border-radius:9px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}',
      '.dshRecycleBin_itemMain{flex:1 1 auto;min-width:0}',
      '.dshRecycleBin_itemHeading{display:flex;align-items:center;gap:8px;min-width:0}',
      '.dshRecycleBin_itemTitle{margin:0;flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;font-size:15px;line-height:22px;font-weight:600}',
      '.dshRecycleBin_itemBadges{display:flex;align-items:center;justify-content:flex-end;gap:6px;flex:none;flex-wrap:wrap}',
      '.dshRecycleBin_statusTag{box-sizing:border-box;display:inline-flex;align-items:center;height:20px;padding:0 7px;border:1px solid var(--dsw-alias-border-l2);border-radius:6px;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px;white-space:nowrap}',
      '.dshRecycleBin_remaining{box-sizing:border-box;display:inline-flex;align-items:center;height:22px;padding:0 8px;border-radius:999px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary);font-size:11.5px;font-weight:500;line-height:18px;white-space:nowrap;font-variant-numeric:tabular-nums}',
      '.dshRecycleBin_remaining[data-urgent="true"]{color:var(--dsw-alias-label-primary);border:1px solid color-mix(in srgb,var(--dsw-alias-state-warn-primary) 46%,transparent);background:color-mix(in srgb,var(--dsw-alias-state-warn-primary) 11%,transparent)}',
      '.dshRecycleBin_remaining[data-urgent="true"]::before{content:"";display:inline-block;flex:none;width:5px;height:5px;margin-right:5px;border-radius:50%;background:var(--dsw-alias-state-warn-primary)}',
      '.dshRecycleBin_folderLine{display:flex;align-items:center;gap:6px;min-width:0;margin-top:4px;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dshRecycleBin_folderIcon{display:inline-flex;flex:none}',
      '.dshRecycleBin_folderName{flex:0 1 auto;min-width:0;max-width:45%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;color:var(--dsw-alias-label-primary);font-weight:500}',
      '.dshRecycleBin_folderPath{flex:1 1 auto;min-width:0;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}',
      '.dshRecycleBin_itemBottom{display:flex;align-items:flex-end;justify-content:space-between;gap:12px 18px;flex-wrap:wrap;margin-top:12px}',
      '.dshRecycleBin_meta{display:flex;align-items:flex-start;gap:8px 24px;flex-wrap:wrap;margin:0;padding:0}',
      '.dshRecycleBin_metaItem{display:flex;flex-direction:column;gap:2px;min-width:0}',
      '.dshRecycleBin_metaLabel{margin:0;color:var(--dsw-alias-label-secondary);font-size:11px;line-height:16px}',
      '.dshRecycleBin_metaValue{margin:0;color:var(--dsw-alias-label-primary);font-size:12px;line-height:18px;font-variant-numeric:tabular-nums}',
      '.dshRecycleBin_actions{display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-left:auto}',
      '.dshRecycleBin_button{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;gap:6px;height:32px;margin:0;padding:0 12px;border:1px solid var(--dsw-alias-border-l2);border-radius:8px;background:transparent;color:var(--dsw-alias-label-primary);font:inherit;font-size:12.5px;font-weight:500;line-height:18px;white-space:nowrap;cursor:pointer;transition:background-color .12s ease,border-color .12s ease,opacity .12s ease}',
      '.dshRecycleBin_button:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-label-primary) 6%,transparent)}',
      '.dshRecycleBin_button:focus-visible{outline:2px solid var(--dsw-alias-brand-primary);outline-offset:2px}',
      '.dshRecycleBin_button:disabled{opacity:.55;cursor:default}',
      '.dshRecycleBin_restoreButton{border-color:var(--dsw-alias-brand-primary);background:var(--dsw-alias-brand-primary);color:var(--dsw-alias-bg-base);font-weight:600}',
      '.dshRecycleBin_restoreButton:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-brand-primary) 86%,var(--dsw-alias-bg-base))}',
      '.dshRecycleBin_dangerButton{border-color:transparent;background:transparent;color:var(--dsw-alias-label-secondary);font-size:12px;font-weight:400;padding:0 8px}',
      '.dshRecycleBin_dangerButton:hover:not(:disabled){color:var(--dsw-alias-state-error-primary);background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 9%,transparent)}',
      '.dshRecycleBin_confirmPanel{display:flex;align-items:center;justify-content:space-between;gap:10px 16px;flex-wrap:wrap;margin-top:12px;padding:10px 12px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 28%,transparent);border-radius:10px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 7%,transparent)}',
      '.dshRecycleBin_confirmText{flex:1 1 240px;margin:0;color:var(--dsw-alias-state-error-primary);font-size:12.5px;line-height:19px}',
      '.dshRecycleBin_confirmActions{display:flex;align-items:center;gap:6px;flex-wrap:wrap;margin-left:auto}',
      '.dshRecycleBin_confirmDeleteButton{box-sizing:border-box;display:inline-flex;align-items:center;justify-content:center;height:30px;margin:0;padding:0 11px;border:1px solid color-mix(in srgb,var(--dsw-alias-state-error-primary) 46%,transparent);border-radius:8px;background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 13%,transparent);color:var(--dsw-alias-state-error-primary);font:inherit;font-size:12px;font-weight:600;line-height:18px;cursor:pointer}',
      '.dshRecycleBin_confirmDeleteButton:hover:not(:disabled){background:color-mix(in srgb,var(--dsw-alias-state-error-primary) 21%,transparent)}',
      '.dshRecycleBin_confirmDeleteButton:focus-visible{outline:2px solid var(--dsw-alias-state-error-primary);outline-offset:2px}',
      '.dshRecycleBin_confirmDeleteButton:disabled{opacity:.55;cursor:default}',
      '.dshRecycleBin_smallButton{height:30px;padding:0 10px;font-size:12px}',
      '.dshRecycleBin_hint{display:flex;align-items:flex-start;gap:8px;margin:20px 2px 0;color:var(--dsw-alias-label-secondary);font-size:12px;line-height:18px}',
      '.dshRecycleBin_hintIcon{display:inline-flex;flex:none;margin-top:2px}',
      '.dshRecycleBin_empty{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;text-align:center;padding:52px 24px 50px;border:1px dashed var(--dsw-alias-border-l2);border-radius:16px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 2%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_emptyGlyph{box-sizing:border-box;display:grid;place-items:center;width:64px;height:64px;margin-bottom:16px;border:1px solid var(--dsw-alias-border-l2);border-radius:20px;background:var(--dsw-alias-bg-layer-2);color:var(--dsw-alias-label-secondary)}',
      '.dshRecycleBin_emptyTitle{margin:0;font-size:16px;line-height:24px;font-weight:600}',
      '.dshRecycleBin_emptyText{max-width:420px;margin:6px 0 18px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}',
      '.dshRecycleBin_statePanel{box-sizing:border-box;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;min-height:300px;padding:40px 24px;border:1px solid var(--dsw-alias-border-l2);border-radius:16px;background:color-mix(in srgb,var(--dsw-alias-label-primary) 2%,var(--dsw-alias-bg-layer-1))}',
      '.dshRecycleBin_stateTitle{margin:12px 0 0;font-size:15px;line-height:22px;font-weight:600}',
      '.dshRecycleBin_stateText{max-width:360px;margin:5px 0 16px;color:var(--dsw-alias-label-secondary);font-size:13px;line-height:20px}',
      '.dshRecycleBin_spinner{box-sizing:border-box;width:24px;height:24px;border:2px solid color-mix(in srgb,var(--dsw-alias-label-secondary) 24%,transparent);border-top-color:var(--dsw-alias-label-primary);border-radius:50%;animation:dshRecycleBin_spin .8s linear infinite}',
      '.dshRecycleBin_stateIcon{display:inline-flex;color:var(--dsw-alias-label-secondary)}',
      '.dshRecycleBin_srOnly{position:absolute!important;width:1px!important;height:1px!important;padding:0!important;margin:-1px!important;overflow:hidden!important;clip:rect(0,0,0,0)!important;white-space:nowrap!important;border:0!important}',
      '@keyframes dshRecycleBin_spin{to{transform:rotate(360deg)}}',
      '@media (max-width:700px){.dshRecycleBin_inner{padding-left:20px;padding-right:20px}.dshRecycleBin_header{gap:12px}.dshRecycleBin_countChip{display:none}.dshRecycleBin_itemHeading{align-items:flex-start;flex-wrap:wrap}.dshRecycleBin_itemBadges{margin-left:0}.dshRecycleBin_actions{margin-left:0;width:100%}.dshRecycleBin_restoreButton{flex:1 1 auto}.dshRecycleBin_folderName{max-width:55%}}',
      '@media (max-width:480px){.dshRecycleBin_inner{padding-left:14px;padding-right:14px}.dshRecycleBin_item{padding:14px}.dshRecycleBin_itemGlyph{display:none}.dshRecycleBin_folderLine{margin-top:4px}.dshRecycleBin_retentionCard{padding:14px}.dshRecycleBin_retentionFieldset{width:100%}.dshRecycleBin_segmented{width:100%}.dshRecycleBin_segment{flex:1 1 0}}',
      '@media (prefers-reduced-motion:reduce){.dshRecycleBin_spinner{animation:none}.dshRecycleBin_footerButton,.dshRecycleBin_item,.dshRecycleBin_button,.dshRecycleBin_segment{transition:none}}',
    ].join('\n')

    class ApiError extends Error {
      constructor(code, message, details) {
        super(message || code)
        this.name = 'ApiError'
        this.code = code || 'unknown'
        this.details = details
      }
    }

    function errorText(t, error) {
      const key = ERROR_KEYS[error && error.code]
      return t(key || 'error.unknown')
    }

    function createStore() {
      let state = { snapshot: null, loading: true, error: null, busy: null }
      let revision = 0
      const listeners = new Set()
      const getSnapshot = () => state
      const subscribe = (listener) => {
        listeners.add(listener)
        return () => { listeners.delete(listener) }
      }
      const setState = (patch) => {
        state = { ...state, ...patch }
        for (const listener of [...listeners]) listener()
      }

      async function call(name, init) {
        let response
        try {
          response = await fetch(`${API}/${name}`, {
            credentials: 'same-origin',
            cache: 'no-store',
            ...init,
          })
        } catch {
          throw new ApiError('network', 'The connection to DeepSeek Harness failed.')
        }
        let data
        try {
          data = await response.json()
        } catch {
          throw new ApiError('internal', 'The Host returned an unreadable response.')
        }
        if (response.ok && data && data.ok === true) return data.value
        const failure = data && typeof data === 'object' ? data.error : undefined
        throw new ApiError(failure?.code || 'internal', failure?.message || response.statusText, failure?.details)
      }

      async function refresh() {
        const seen = revision
        if (state.snapshot === null) setState({ loading: true })
        try {
          const snapshot = await call('state', { method: 'GET' })
          if (seen !== revision) return
          revision += 1
          setState({ snapshot, loading: false, error: null })
        } catch (error) {
          if (seen !== revision) return
          setState({ loading: false, error })
        }
      }

      async function mutate(key, name, body) {
        if (state.busy !== null) throw new ApiError('busy', 'Another recycle-bin operation is still in progress.')
        setState({ busy: key })
        try {
          const value = await call(name, {
            method: 'POST',
            headers: { 'content-type': 'application/json' },
            body: JSON.stringify(body),
          })
          revision += 1
          setState({ snapshot: value.snapshot, busy: null, error: null })
          return value
        } catch (error) {
          setState({ busy: null })
          throw error
        }
      }

      return {
        getSnapshot,
        subscribe,
        refresh,
        deleteSession: (sessionId) => mutate(`delete:${sessionId}`, 'delete', { sessionId }),
        restoreSession: (sessionId) => mutate(`restore:${sessionId}`, 'restore', { sessionId }),
        purgeSession: (sessionId) => mutate(`purge:${sessionId}`, 'purge', { sessionId }),
        setRetention: (days) => mutate('retention', 'retention', { days }),
      }
    }

    function formatBytes(bytes) {
      if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
      if (bytes < 1024) return `${Math.round(bytes)} B`
      const units = ['KB', 'MB', 'GB', 'TB']
      let value = bytes / 1024
      let unit = 0
      while (value >= 1024 && unit < units.length - 1) {
        value /= 1024
        unit += 1
      }
      const digits = value >= 100 ? 0 : value >= 10 ? 1 : 2
      return `${value.toFixed(digits).replace(/\.0+$|(\.\d*[1-9])0+$/, '$1')} ${units[unit]}`
    }

    function dateTime(ms) {
      try {
        return new Intl.DateTimeFormat(document.documentElement.lang || navigator.language || 'en', {
          year: 'numeric', month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit',
        }).format(new Date(ms))
      } catch {
        return new Date(ms).toLocaleString()
      }
    }

    function remainingText(t, ms) {
      if (ms <= 0) return t('expiringSoon')
      if (ms >= 86_400_000) {
        const days = Math.ceil(ms / 86_400_000)
        return days === 1 ? t('remainingDayOne') : t('remainingDays', { days })
      }
      if (ms >= 3_600_000) {
        const hours = Math.ceil(ms / 3_600_000)
        return hours === 1 ? t('remainingHourOne') : t('remainingHours', { hours })
      }
      return t('remainingMinutes', { minutes: Math.max(1, Math.ceil(ms / 60_000)) })
    }

    function Svg({ size = 18, viewBox = '0 0 24 24', strokeWidth = 1.8, children }) {
      return h('svg', {
        width: size, height: size, viewBox, fill: 'none', stroke: 'currentColor',
        strokeWidth, strokeLinecap: 'round', strokeLinejoin: 'round', 'aria-hidden': true,
        focusable: 'false',
      }, children)
    }

    function TrashIcon({ size = 18 }) {
      return h(Svg, { size }, [
        h('path', { key: 'lid', d: 'M4.5 7.25h15' }),
        h('path', { key: 'handle', d: 'M9.25 7.25V4.9c0-.58.47-1.05 1.05-1.05h3.4c.58 0 1.05.47 1.05 1.05v2.35' }),
        h('path', { key: 'body', d: 'M6.7 7.25l.82 11.3c.05.7.63 1.25 1.34 1.25h6.28c.71 0 1.29-.55 1.34-1.25l.82-11.3' }),
        h('path', { key: 'slot1', d: 'M10.15 10.9v4.7' }),
        h('path', { key: 'slot2', d: 'M13.85 10.9v4.7' }),
      ])
    }

    function RestoreIcon({ size = 18 }) {
      return h(Svg, { size }, [
        h('path', { key: 'arc', d: 'M5.1 10.1A7.35 7.35 0 1 1 6.45 16.7' }),
        h('path', { key: 'head', d: 'M4.25 5.15v5.1h5.1' }),
      ])
    }

    function FolderIcon({ size = 16 }) {
      return h(Svg, { size }, [
        h('path', { key: 'folder', d: 'M3.5 7.25a2 2 0 0 1 2-2h3.75l2 2h7.25a2 2 0 0 1 2 2v7.5a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z' }),
      ])
    }

    function ChatIcon({ size = 18 }) {
      return h(Svg, { size }, [
        h('path', { key: 'bubble', d: 'M5.1 5.3h13.8a1.6 1.6 0 0 1 1.6 1.6v8.3a1.6 1.6 0 0 1-1.6 1.6h-7.35L7.05 20v-3.2H5.1a1.6 1.6 0 0 1-1.6-1.6V6.9a1.6 1.6 0 0 1 1.6-1.6z' }),
        h('path', { key: 'line1', d: 'M8.1 9.5h7.8' }),
        h('path', { key: 'line2', d: 'M8.1 12.7h5.2' }),
      ])
    }

    function ClockIcon({ size = 16 }) {
      return h(Svg, { size }, [
        h('circle', { key: 'circle', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'hands', d: 'M12 7.4v4.9l3.1 1.85' }),
      ])
    }

    function CheckIcon({ size = 17 }) {
      return h(Svg, { size }, [
        h('circle', { key: 'circle', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'check', d: 'M8.2 12.25l2.65 2.65 4.95-5.5' }),
      ])
    }

    function AlertIcon({ size = 17 }) {
      return h(Svg, { size }, [
        h('path', { key: 'tri', d: 'M12 4.15l9.1 15.2H2.9z' }),
        h('path', { key: 'stem', d: 'M12 9.1v4.55' }),
        h('path', { key: 'dot', d: 'M12 16.45h.01' }),
      ])
    }

    function InfoIcon({ size = 16 }) {
      return h(Svg, { size }, [
        h('circle', { key: 'circle', cx: 12, cy: 12, r: 8.5 }),
        h('path', { key: 'stem', d: 'M12 10.7v5' }),
        h('path', { key: 'dot', d: 'M12 7.7h.01' }),
      ])
    }

    function Notice({ tone, children, focusRef }) {
      const Icon = tone === 'success' ? CheckIcon : tone === 'warning' ? AlertIcon : AlertIcon
      return h('div', {
        ref: focusRef,
        tabIndex: -1,
        className: 'dshRecycleBin_notice',
        'data-tone': tone,
        role: tone === 'error' ? 'alert' : 'status',
      }, [
        h('span', { key: 'icon', className: 'dshRecycleBin_noticeIcon' }, h(Icon, { size: 17 })),
        h('span', { key: 'text' }, children),
      ])
    }

    function currentSessionId(ctx) {
      try {
        const source = ctx.get('uiSession')?.adapter?.current
        const binding = source?.getSnapshot ? source.getSnapshot() : source?.value
        return typeof binding?.key === 'string' ? binding.key : undefined
      } catch {
        return undefined
      }
    }

    return {
      inject: ['slots', 'locale', 'contextMenus', 'layout'],
      apply(ctx) {
        const store = createStore()
        const boundT = ctx.locale.bind(NS)

        ctx.effect(() => ctx.locale.register(NS, { en, zh }), 'dsh-recycle-bin: dictionaries')
        ctx.effect(() => {
          const style = document.createElement('style')
          style.dataset.plugin = PACKAGE
          style.textContent = CSS
          document.head.appendChild(style)
          return () => { style.remove() }
        }, 'dsh-recycle-bin: styles')

        function SidebarAction(props) {
          const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
          const panelInfo = ctx.layout.panelInfo
          const active = useSyncExternalStore(
            panelInfo.subscribe,
            () => panelInfo.getSnapshot().activePanelId === PANEL_ID,
            () => false,
          )
          const t = props && typeof props.t === 'function' ? props.t : boundT
          const wide = props?.wide !== false
          const count = state.snapshot ? state.snapshot.items.length : 0
          const label = count === 1 ? t('sidebarAriaOne') : count > 0 ? t('sidebarAria', { count }) : t('sidebarAriaEmpty')
          return h('div', { className: 'dshRecycleBin_footerWrap' },
            h('button', {
              type: 'button',
              className: 'dshRecycleBin_footerButton',
              'data-rail': wide ? undefined : 'true',
              'data-active': active ? 'true' : undefined,
              'aria-label': label,
              'aria-current': active ? 'page' : undefined,
              title: wide ? t('sidebarTitle') : label,
              onClick: () => { ctx.layout.selectPanel(PANEL_ID) },
            }, [
              h('span', { key: 'icon', className: 'dshRecycleBin_footerIcon' }, h(TrashIcon, { size: 18 })),
              wide ? h('span', { key: 'label', className: 'dshRecycleBin_footerLabel' }, t('sidebarLabel')) : null,
              count > 0 ? h('span', { key: 'badge', className: 'dshRecycleBin_footerBadge', 'aria-hidden': true }, count > 99 ? '99+' : String(count)) : null,
            ]),
          )
        }

        function RecycleBinPage(props) {
          const t = props && typeof props.t === 'function' ? props.t : boundT
          const state = useSyncExternalStore(store.subscribe, store.getSnapshot, store.getSnapshot)
          const [notice, setNotice] = useState(null)
          const [confirming, setConfirming] = useState(null)
          const [retentionConfirm, setRetentionConfirm] = useState(null)
          const [now, setNow] = useState(() => Date.now())
          const noticeRef = useRef(null)
          const pageTitleRef = useRef(null)
          const retentionGroupRef = useRef(null)
          const retentionCancelRef = useRef(null)
          const purgeCancelRef = useRef(null)
          const purgeTriggerRefs = useRef(new Map())
          const focusNoticeRef = useRef(false)
          const returnRetentionFocusRef = useRef(false)
          const returnPurgeFocusRef = useRef(false)
          const returnPurgeItemRef = useRef(null)
          const previousIdsRef = useRef(new Set())

          useEffect(() => {
            void store.refresh()
            const timer = setInterval(() => { setNow(Date.now()) }, 30_000)
            return () => { clearInterval(timer) }
          }, [])

          const snapshot = state.snapshot
          const busy = state.busy
          const items = snapshot ? snapshot.items : []
          const locked = busy !== null || retentionConfirm !== null
          const setFailure = (error) => {
            focusNoticeRef.current = true
            setNotice({ tone: 'error', text: errorText(t, error) })
          }

          useEffect(() => {
            if (confirming !== null && !items.some((item) => item.sessionId === confirming)) {
              returnPurgeFocusRef.current = false
              setConfirming(null)
            }
          }, [snapshot, confirming])

          useEffect(() => {
            if (retentionConfirm !== null) {
              retentionCancelRef.current?.focus()
            } else if (returnRetentionFocusRef.current) {
              returnRetentionFocusRef.current = false
              retentionGroupRef.current?.querySelector('input:checked')?.focus()
            }
          }, [retentionConfirm])

          useEffect(() => {
            if (confirming !== null) {
              purgeCancelRef.current?.focus()
            } else if (returnPurgeFocusRef.current) {
              returnPurgeFocusRef.current = false
              const sessionId = returnPurgeItemRef.current
              if (sessionId !== null) purgeTriggerRefs.current.get(sessionId)?.focus()
            }
          }, [confirming])

          useEffect(() => {
            if (notice !== null && focusNoticeRef.current) {
              focusNoticeRef.current = false
              noticeRef.current?.focus()
            }
          }, [notice])

          // If an item disappears without a button action (for example, the
          // Host expiry timer removes it while its action had focus), put focus
          // somewhere meaningful instead of letting it fall out of the page.
          useEffect(() => {
            const nextIds = new Set(items.map((item) => item.sessionId))
            const previousIds = previousIdsRef.current
            const removed = [...previousIds].some((sessionId) => !nextIds.has(sessionId))
            if (removed && (document.activeElement === null || document.activeElement === document.body)) {
              if (noticeRef.current !== null) noticeRef.current.focus()
              else pageTitleRef.current?.focus()
            }
            previousIdsRef.current = nextIds
          }, [snapshot])

          async function applyRetention(days) {
            if (busy !== null) return
            try {
              const value = await store.setRetention(days)
              setRetentionConfirm(null)
              focusNoticeRef.current = true
              if (value.expiredCount > 0) {
                setNotice({
                  tone: 'warning',
                  text: t('retentionSavedExpired', { days, count: value.expiredCount }),
                })
              } else {
                setNotice({ tone: 'success', text: t('retentionSaved', { days }) })
              }
            } catch (error) {
              setRetentionConfirm(null)
              setFailure(error)
            }
          }

          function chooseRetention(days) {
            if (busy !== null || retentionConfirm !== null || !snapshot || snapshot.retentionDays === days) return
            const wouldExpire = snapshot.items.filter(
              (item) => item.deletedAt + days * 86_400_000 <= Date.now(),
            ).length
            setNotice(null)
            setConfirming(null)
            returnPurgeFocusRef.current = false
            if (wouldExpire > 0) {
              setRetentionConfirm({ days, count: wouldExpire })
              return
            }
            void applyRetention(days)
          }

          function cancelRetentionChange() {
            returnRetentionFocusRef.current = true
            setRetentionConfirm(null)
          }

          function confirmRetentionChange() {
            if (retentionConfirm === null) return
            void applyRetention(retentionConfirm.days)
          }

          function cancelPurge(item) {
            returnPurgeFocusRef.current = true
            returnPurgeItemRef.current = item.sessionId
            setConfirming(null)
          }

          async function restore(item) {
            if (locked) return
            setNotice(null)
            setConfirming(null)
            try {
              const value = await store.restoreSession(item.sessionId)
              const folder = value.workspaceTitle
              let text
              let tone = 'success'
              if (value.folderMissing) {
                text = t('restoredUngrouped')
                tone = 'warning'
              } else if (folder) {
                text = item.wasArchived ? t('restoredArchived', { folder }) : t('restored', { folder })
              } else {
                text = t('restoredUngroupedOriginal')
              }
              focusNoticeRef.current = true
              setNotice({ tone, text })
            } catch (error) {
              setFailure(error)
            }
          }

          async function purge(item) {
            if (locked) return
            setNotice(null)
            returnPurgeFocusRef.current = false
            try {
              await store.purgeSession(item.sessionId)
              setConfirming(null)
              focusNoticeRef.current = true
              setNotice({ tone: 'success', text: t('purged') })
            } catch (error) {
              setConfirming(null)
              setFailure(error)
            }
          }

          const header = h('header', { className: 'dshRecycleBin_header' }, [
            h('div', { key: 'hero', className: 'dshRecycleBin_hero' }, [
              h('span', { key: 'icon', className: 'dshRecycleBin_heroIcon' }, h(TrashIcon, { size: 24 })),
              h('div', { key: 'copy', style: { minWidth: 0 } }, [
                h('h1', { key: 'title', ref: pageTitleRef, tabIndex: -1, className: 'dshRecycleBin_title' }, t('pageTitle')),
                h('p', { key: 'subtitle', className: 'dshRecycleBin_subtitle' }, t('pageSubtitle')),
              ]),
            ]),
            snapshot
              ? h('span', { key: 'count', className: 'dshRecycleBin_countChip' },
                t(items.length === 1 ? 'itemCountOne' : 'itemCountMany', { count: items.length }))
              : null,
          ])

          const retention = snapshot ? h('section', {
            key: 'retention', className: 'dshRecycleBin_retentionCard', 'aria-labelledby': 'dsh-recycle-bin-retention-title',
          }, [
            h('div', { key: 'copy', className: 'dshRecycleBin_retentionCopy' }, [
              h('h2', { key: 'title', id: 'dsh-recycle-bin-retention-title', className: 'dshRecycleBin_sectionTitle' }, t('retentionTitle')),
              h('p', { key: 'text', className: 'dshRecycleBin_retentionText' }, t('retentionDescription')),
            ]),
            h('fieldset', { key: 'control', className: 'dshRecycleBin_retentionFieldset', 'aria-busy': busy === 'retention' ? 'true' : undefined }, [
              h('legend', { key: 'legend', className: 'dshRecycleBin_srOnly' }, t('retentionTitle')),
              h('div', { key: 'options', ref: retentionGroupRef, className: 'dshRecycleBin_segmented' }, [14, 30].map((days) =>
                h('label', { key: days, className: 'dshRecycleBin_segment' }, [
                  h('input', {
                    key: 'input',
                    type: 'radio',
                    name: 'dsh-recycle-bin-retention',
                    value: String(days),
                    className: 'dshRecycleBin_radio',
                    checked: snapshot.retentionDays === days,
                    disabled: locked,
                    onChange: () => { chooseRetention(days) },
                  }),
                  h('span', { key: 'label' }, t('retentionDays', { days })),
                ]),
              )),
              busy === 'retention'
                ? h('div', { key: 'saving', className: 'dshRecycleBin_retentionSaving', role: 'status' }, t('retentionSaving'))
                : null,
            ]),
            retentionConfirm === null ? null : h('div', {
              key: 'retentionConfirm',
              className: 'dshRecycleBin_retentionConfirm',
              role: 'alertdialog',
              'aria-labelledby': 'dsh-recycle-bin-retention-warning',
              onKeyDown: (event) => {
                if (event.key !== 'Escape') return
                event.preventDefault()
                event.stopPropagation()
                cancelRetentionChange()
              },
            }, [
              h('span', { key: 'icon', className: 'dshRecycleBin_retentionConfirmIcon' }, h(AlertIcon, { size: 18 })),
              h('p', {
                key: 'text',
                id: 'dsh-recycle-bin-retention-warning',
                className: 'dshRecycleBin_retentionConfirmText',
              }, t(retentionConfirm.count === 1 ? 'retentionShortenOne' : 'retentionShortenMany', {
                days: retentionConfirm.days,
                count: retentionConfirm.count,
              })),
              h('div', { key: 'actions', className: 'dshRecycleBin_retentionConfirmActions' }, [
                h('button', {
                  key: 'cancel',
                  ref: retentionCancelRef,
                  type: 'button',
                  className: 'dshRecycleBin_button dshRecycleBin_smallButton',
                  disabled: busy !== null,
                  onClick: cancelRetentionChange,
                }, t('cancel')),
                h('button', {
                  key: 'confirm',
                  type: 'button',
                  className: 'dshRecycleBin_confirmDeleteButton',
                  disabled: busy !== null,
                  onClick: confirmRetentionChange,
                }, busy === 'retention' ? t('retentionSaving') : t('retentionShortenConfirmAction')),
              ]),
            ]),
          ]) : null

          let content
          if (snapshot === null && state.loading) {
            content = h('div', { className: 'dshRecycleBin_statePanel', role: 'status' }, [
              h('span', { key: 'spinner', className: 'dshRecycleBin_spinner', 'aria-hidden': true }),
              h('p', { key: 'text', className: 'dshRecycleBin_stateText', style: { marginTop: 12 } }, t('loading')),
            ])
          } else if (snapshot === null) {
            content = h('div', { className: 'dshRecycleBin_statePanel', role: 'alert' }, [
              h('span', { key: 'icon', className: 'dshRecycleBin_stateIcon' }, h(AlertIcon, { size: 26 })),
              h('h2', { key: 'title', className: 'dshRecycleBin_stateTitle' }, t('loadFailedTitle')),
              h('p', { key: 'text', className: 'dshRecycleBin_stateText' }, t('loadFailedHint')),
              h('button', { key: 'retry', type: 'button', className: 'dshRecycleBin_button', onClick: () => { void store.refresh() } }, t('retry')),
            ])
          } else if (items.length === 0) {
            content = h('div', { className: 'dshRecycleBin_empty' }, [
              h('span', { key: 'glyph', className: 'dshRecycleBin_emptyGlyph' }, h(TrashIcon, { size: 30 })),
              h('h2', { key: 'title', className: 'dshRecycleBin_emptyTitle' }, t('emptyTitle')),
              h('p', { key: 'text', className: 'dshRecycleBin_emptyText' }, t('emptyHint')),
              h('button', {
                key: 'back',
                type: 'button',
                className: 'dshRecycleBin_button',
                onClick: () => { ctx.layout.selectPanel(null) },
              }, t('backToConversations')),
            ])
          } else {
            content = h('section', { 'aria-labelledby': 'dsh-recycle-bin-list-title' }, [
              h('div', { key: 'heading', className: 'dshRecycleBin_listHeader' }, [
                h('h2', { key: 'title', id: 'dsh-recycle-bin-list-title', className: 'dshRecycleBin_sectionTitle' }, t('deletedSection')),
                h('span', { key: 'count', className: 'dshRecycleBin_listCount' },
                  t(items.length === 1 ? 'itemCountOne' : 'itemCountMany', { count: items.length })),
              ]),
              h('ul', { key: 'list', className: 'dshRecycleBin_list' }, items.map((item) => {
                const title = item.title || t('untitled')
                const folderLabel = item.workspaceTitle || (item.cwd ? item.cwd : t('ungrouped'))
                const showPath = item.cwd && item.workspaceTitle && item.cwd !== item.workspaceTitle
                const restoring = busy === `restore:${item.sessionId}`
                const purging = busy === `purge:${item.sessionId}`
                const pendingDelete = confirming === item.sessionId
                return h('li', { key: item.sessionId, className: 'dshRecycleBin_item' }, [
                  h('div', { key: 'top', className: 'dshRecycleBin_itemTop' }, [
                    h('span', { key: 'glyph', className: 'dshRecycleBin_itemGlyph' }, h(ChatIcon, { size: 18 })),
                    h('div', { key: 'main', className: 'dshRecycleBin_itemMain' }, [
                      h('div', { key: 'heading', className: 'dshRecycleBin_itemHeading' }, [
                        h('h3', { key: 'title', className: 'dshRecycleBin_itemTitle', title }, title),
                        h('div', { key: 'badges', className: 'dshRecycleBin_itemBadges' }, [
                          item.wasArchived ? h('span', { key: 'archived', className: 'dshRecycleBin_statusTag' }, t('statusArchived')) : null,
                          item.wasPinned ? h('span', { key: 'pinned', className: 'dshRecycleBin_statusTag' }, t('statusPinned')) : null,
                          h('span', {
                            key: 'remaining',
                            className: 'dshRecycleBin_remaining',
                            'data-urgent': item.expiresAt - now <= 86_400_000 ? 'true' : undefined,
                            title: dateTime(item.expiresAt),
                          }, remainingText(t, item.expiresAt - now)),
                        ]),
                      ]),
                      h('div', {
                        key: 'folder',
                        className: 'dshRecycleBin_folderLine',
                        'aria-label': t('originalFolderAria', { path: item.cwd || folderLabel }),
                      }, [
                        h('span', { key: 'icon', className: 'dshRecycleBin_folderIcon' }, h(FolderIcon, { size: 15 })),
                        h('span', { key: 'name', className: 'dshRecycleBin_folderName' }, folderLabel),
                        showPath ? h('span', { key: 'path', className: 'dshRecycleBin_folderPath', title: item.cwd }, item.cwd) : null,
                      ]),
                    ]),
                  ]),
                  h('div', { key: 'bottom', className: 'dshRecycleBin_itemBottom' }, [
                    h('dl', { key: 'meta', className: 'dshRecycleBin_meta' }, [
                      h('div', { key: 'deleted', className: 'dshRecycleBin_metaItem' }, [
                        h('dt', { key: 'label', className: 'dshRecycleBin_metaLabel' }, t('deletedAt')),
                        h('dd', { key: 'value', className: 'dshRecycleBin_metaValue' }, dateTime(item.deletedAt)),
                      ]),
                      h('div', { key: 'expiry', className: 'dshRecycleBin_metaItem' }, [
                        h('dt', { key: 'label', className: 'dshRecycleBin_metaLabel' }, t('autoDeleteAt')),
                        h('dd', { key: 'value', className: 'dshRecycleBin_metaValue' }, dateTime(item.expiresAt)),
                      ]),
                      h('div', { key: 'size', className: 'dshRecycleBin_metaItem' }, [
                        h('dt', { key: 'label', className: 'dshRecycleBin_metaLabel' }, t('size')),
                        h('dd', { key: 'value', className: 'dshRecycleBin_metaValue' }, formatBytes(item.sizeBytes)),
                      ]),
                    ]),
                    h('div', { key: 'actions', className: 'dshRecycleBin_actions' }, [
                      h('button', {
                        key: 'restore',
                        type: 'button',
                        className: 'dshRecycleBin_button dshRecycleBin_restoreButton',
                        disabled: locked,
                        title: item.cwd ? t('restoreToPath', { path: item.cwd }) : undefined,
                        onClick: () => { void restore(item) },
                      }, [
                        h(RestoreIcon, { key: 'icon', size: 16 }),
                        h('span', { key: 'label' }, restoring ? t('restoring') : t('restore')),
                      ]),
                      h('button', {
                        key: 'purge',
                        type: 'button',
                        className: 'dshRecycleBin_button dshRecycleBin_dangerButton',
                        ref: (node) => {
                          if (node) purgeTriggerRefs.current.set(item.sessionId, node)
                          else purgeTriggerRefs.current.delete(item.sessionId)
                        },
                        disabled: locked,
                        'aria-expanded': pendingDelete ? 'true' : 'false',
                        'aria-controls': pendingDelete ? `dsh-recycle-bin-purge-confirm-${item.sessionId}` : undefined,
                        onClick: () => {
                          setNotice(null)
                          if (pendingDelete) {
                            cancelPurge(item)
                          } else {
                            returnPurgeFocusRef.current = false
                            setConfirming(item.sessionId)
                          }
                        },
                      }, t('purge')),
                    ]),
                  ]),
                  pendingDelete ? h('div', {
                    key: 'confirm',
                    id: `dsh-recycle-bin-purge-confirm-${item.sessionId}`,
                    className: 'dshRecycleBin_confirmPanel',
                    role: 'group',
                    'aria-label': t('purgeConfirmTitle'),
                    onKeyDown: (event) => {
                      if (event.key !== 'Escape') return
                      event.preventDefault()
                      event.stopPropagation()
                      cancelPurge(item)
                    },
                  }, [
                    h('p', { key: 'text', className: 'dshRecycleBin_confirmText' }, t('purgeConfirmTitle')),
                    h('div', { key: 'actions', className: 'dshRecycleBin_confirmActions' }, [
                      h('button', {
                        key: 'cancel',
                        ref: purgeCancelRef,
                        type: 'button',
                        className: 'dshRecycleBin_button dshRecycleBin_smallButton',
                        disabled: locked,
                        onClick: () => { cancelPurge(item) },
                      }, t('cancel')),
                      h('button', {
                        key: 'confirm',
                        type: 'button',
                        className: 'dshRecycleBin_confirmDeleteButton',
                        disabled: locked,
                        onClick: () => { void purge(item) },
                      }, purging ? t('purging') : t('purgeConfirm')),
                    ]),
                  ]) : null,
                ])
              })),
            ])
          }

          return h('div', { className: 'dshRecycleBin_page', role: 'region', 'aria-label': t('pageTitle') },
            h('div', { className: 'dshRecycleBin_inner' }, [
              header,
              retention,
              state.error !== null && snapshot !== null
                ? h(Notice, { key: 'refreshError', tone: 'warning' }, t('refreshFailed'))
                : null,
              notice !== null ? h(Notice, { key: 'notice', tone: notice.tone, focusRef: noticeRef }, notice.text) : null,
              h('div', { key: 'content' }, content),
              h('div', { key: 'hint', className: 'dshRecycleBin_hint' }, [
                h(ClockIcon, { key: 'icon', size: 16, className: 'dshRecycleBin_hintIcon' }),
                h('span', { key: 'text' }, t('hint')),
              ]),
            ]),
          )
        }

        ctx.slots.inject('main', () => ctx.slots.register({
          name: 'main', key: PANEL_ID, locale: NS,
        }, RecycleBinPage))

        ctx.slots.inject('sidebar.footer.action', () => ctx.slots.register({
          name: 'sidebar.footer.action', id: PANEL_ID, order: 40, label: () => boundT('sidebarLabel'), locale: NS,
        }, SidebarAction))

        ctx.slots.inject('contextMenu.icon', () => ctx.slots.register({
          name: 'contextMenu.icon', key: ICON_KEY,
        }, TrashIcon))

        ctx.effect(() => ctx.contextMenus.register({
          id: 'dsh-recycle-bin.delete',
          target: 'session',
          order: 700,
          resolve(target, signal) {
            if (signal && signal.aborted) return []
            return [{
              id: 'delete',
              label: boundT('deleteMenuLabel'),
              icon: { key: ICON_KEY },
              danger: true,
              separatorBefore: true,
              afterContent: true,
              failureLabel: boundT('deleteFailureLabel'),
              run: async () => {
                const wasCurrent = currentSessionId(ctx) === target.sessionId
                try {
                  await store.deleteSession(target.sessionId)
                  if (wasCurrent) {
                    ctx.layout.selectPanel(PANEL_ID)
                    return
                  }
                  ctx.contextMenus.notify(boundT('deletedToast'), true, {
                    label: boundT('openBin'),
                    run: () => { ctx.layout.selectPanel(PANEL_ID) },
                    failureLabel: boundT('openBinFailed'),
                  })
                } catch (error) {
                  ctx.contextMenus.notify(errorText(boundT, error), false)
                }
              },
            }]
          },
        }), 'dsh-recycle-bin: delete menu action')

        ctx.effect(() => {
          void store.refresh()
          const timer = setInterval(() => {
            if (document.visibilityState === 'visible') void store.refresh()
          }, 30_000)
          const onFocus = () => { void store.refresh() }
          window.addEventListener('focus', onFocus)
          return () => {
            clearInterval(timer)
            window.removeEventListener('focus', onFocus)
          }
        }, 'dsh-recycle-bin: state refresh')
      },
    }
  },
})
