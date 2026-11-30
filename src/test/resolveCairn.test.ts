/**
 * @packageDocumentation
 * Tests for the resolve flow: one patch, one-way, and every failure path.
 */
import * as assert from 'assert';
import { resolveCairnFlow } from '../resolveCairn';
import { CairnNotFoundError } from '../store/errors';
import type { CairnPatch, CairnStore } from '../store/cairnStore';
import type { Cairn } from '../../models/cairn';

const CAIRN: Cairn = {
  id: 'c1',
  rootPath: '/repo',
  filePath: 'a.ts',
  codeSnippet: 'x',
  lineRange: [0, 0],
  comment: 'c',
  severity: 'normal',
};
const NOW = new Date('2026-02-03T04:05:06.000Z');

interface Options {
  cairns?: Cairn[];
  updateError?: Error;
  listError?: Error;
}

function setup(options: Options = {}) {
  const updates: { id: string; patch: CairnPatch }[] = [];
  const warnings: string[] = [];
  const store: CairnStore = {
    list: () =>
      options.listError
        ? Promise.reject(options.listError)
        : Promise.resolve(options.cairns ?? [CAIRN]),
    add: () => Promise.reject(new Error('not used')),
    delete: () => Promise.reject(new Error('not used')),
    update(id, patch) {
      updates.push({ id, patch });
      return options.updateError ? Promise.reject(options.updateError) : Promise.resolve(CAIRN);
    },
  };
  const deps = {
    store,
    now: () => NOW,
    warn: (message: string) => {
      warnings.push(message);
    },
  };
  return { deps, updates, warnings };
}

suite('resolveCairnFlow', () => {
  test('resolves an open cairn in one patch with an ISO timestamp', async () => {
    const { deps, updates, warnings } = setup();
    await resolveCairnFlow('c1', deps);
    assert.deepStrictEqual(updates, [
      { id: 'c1', patch: { resolved: true, resolvedAt: '2026-02-03T04:05:06.000Z' } },
    ]);
    assert.deepStrictEqual(warnings, []);
  });

  test('an already resolved cairn is left alone', async () => {
    const resolved = { ...CAIRN, resolved: true, resolvedAt: '2025-01-01T00:00:00.000Z' };
    const { deps, updates, warnings } = setup({ cairns: [resolved] });
    await resolveCairnFlow('c1', deps);
    assert.deepStrictEqual(updates, []);
    assert.deepStrictEqual(warnings, []);
  });

  test('an unknown id warns and writes nothing', async () => {
    const { deps, updates, warnings } = setup({ cairns: [] });
    await resolveCairnFlow('c1', deps);
    assert.deepStrictEqual(updates, []);
    assert.match(warnings[0] ?? '', /no longer exists/);
  });

  test('a cairn removed before the write warns that it is gone', async () => {
    const { deps, warnings } = setup({ updateError: new CairnNotFoundError('c1') });
    await resolveCairnFlow('c1', deps);
    assert.match(warnings[0] ?? '', /no longer exists/);
  });

  test('another store failure warns with the reason', async () => {
    const { deps, warnings } = setup({ updateError: new Error('disk full') });
    await resolveCairnFlow('c1', deps);
    assert.match(warnings[0] ?? '', /could not resolve the cairn\. disk full/);
  });

  test('a list failure warns and writes nothing', async () => {
    const { deps, updates, warnings } = setup({ listError: new Error('corrupt') });
    await resolveCairnFlow('c1', deps);
    assert.deepStrictEqual(updates, []);
    assert.match(warnings[0] ?? '', /corrupt/);
  });
});
