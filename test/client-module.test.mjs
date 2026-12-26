import test from 'node:test'
import assert from 'node:assert/strict'
import { readFile } from 'node:fs/promises'
import vm from 'node:vm'

test('Client module registers through the Module Loader and exposes the expected plugin face', async () => {
  let loaded
  const sandbox = {
    window: {
      __ModuleLoader__: {
        load(spec) { loaded = spec },
      },
    },
  }
  vm.runInNewContext(await readFile(new URL('../client.js', import.meta.url), 'utf8'), sandbox)
  assert.equal(loaded.id, 'dsh-recycle-bin')
  const React = {
    createElement() {},
    useEffect() {},
    useRef() {},
    useState() {},
    useSyncExternalStore() {},
  }
  const plugin = loaded.factory((name) => {
    assert.equal(name, 'react')
    return React
  })
  assert.deepEqual(Array.from(plugin.inject), ['slots', 'locale', 'contextMenus', 'layout'])
  assert.equal(typeof plugin.apply, 'function')
})

test('both locale bundles expose display metadata with the requested plugin name', async () => {
  for (const locale of ['en', 'zh']) {
    const meta = JSON.parse(await readFile(new URL(`../locale/${locale}.json`, import.meta.url), 'utf8'))
    assert.equal(meta.meta.title, 'dsh-Recycle Bin')
    assert.ok(meta.meta.description.length > 40)
  }
})
