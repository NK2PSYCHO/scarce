/**
 * @packageDocumentation
 * Unit tests for `FileCairnStore.delete` using an in-memory fake filesystem.
 */
import * as assert from 'assert';
import { FileCairnStore } from '../store/cairnStore';
import { CairnNotFoundError, CorruptCairnFileError } from '../store/errors';
import { createFakeFs } from './helpers/fakeFs';
import type { Cairn } from '../../models/cairn';

const STORE_PATH = '/storage/cairns.json';

const a: Cairn = {
  id: 'a',
  rootPath: '/repo',
  filePath: 'a.ts',
  codeSnippet: 'a',
  lineRange: [0, 0],
  comment: 'first',
  severity: 'normal',
};
const b: Cairn = { ...a, id: 'b', comment: 'second', severity: 'high' };

function seeded(content: string) {
  const handle = createFakeFs({ files: { [STORE_PATH]: content } });
  return { handle, store: new FileCairnStore(STORE_PATH, handle.fs, () => 'new-id') };
}

function stored(handle: { files: Map<string, string> }): Cairn[] {
  return (JSON.parse(handle.files.get(STORE_PATH) ?? '{}') as { cairns: Cairn[] }).cairns;
}

suite('FileCairnStore.delete', () => {
  test('removes only the given cairn and returns it', async () => {
    const { handle, store } = seeded(JSON.stringify({ version: 1, cairns: [a, b] }));
    const removed = await store.delete('a');
    assert.deepStrictEqual(removed, a);
    assert.deepStrictEqual(stored(handle), [b]);
  });

  test('writes once, through the temp file', async () => {
    const { handle, store } = seeded(JSON.stringify({ version: 1, cairns: [a, b] }));
    await store.delete('b');
    assert.strictEqual(handle.ops.filter((op) => op.startsWith('write')).length, 1);
    assert.strictEqual(handle.ops.filter((op) => op.startsWith('rename')).length, 1);
  });

  test('rejects an unknown id and leaves the file alone', async () => {
    const content = JSON.stringify({ version: 1, cairns: [a] });
    const { handle, store } = seeded(content);
    await assert.rejects(store.delete('nope'), CairnNotFoundError);
    assert.strictEqual(handle.files.get(STORE_PATH), content);
  });

  test('rejects with not found when the file does not exist', async () => {
    const store = new FileCairnStore(STORE_PATH, createFakeFs().fs, () => 'id');
    await assert.rejects(store.delete('a'), CairnNotFoundError);
  });

  test('rejects a corrupt file without touching it', async () => {
    const { handle, store } = seeded('{not json');
    await assert.rejects(store.delete('a'), CorruptCairnFileError);
    assert.strictEqual(handle.files.get(STORE_PATH), '{not json');
  });

  test('a failed delete does not block the next one', async () => {
    const { handle, store } = seeded(JSON.stringify({ version: 1, cairns: [a, b] }));
    const failed = store.delete('nope');
    const ok = store.delete('a');
    await assert.rejects(failed, CairnNotFoundError);
    assert.deepStrictEqual(await ok, a);
    assert.deepStrictEqual(stored(handle), [b]);
  });

  test('overlapping deletes both apply', async () => {
    const { handle, store } = seeded(JSON.stringify({ version: 1, cairns: [a, b] }));
    await Promise.all([store.delete('a'), store.delete('b')]);
    assert.deepStrictEqual(stored(handle), []);
  });
});
