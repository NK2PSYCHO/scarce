/**
 * @packageDocumentation
 * Unit tests for `handleWebviewMessage`: how webview messages (`saveCairn`,
 * `cancel`) map to store calls and to ok/error results, including corrupt-file errors.
 */
import * as assert from 'assert';
import { handleWebviewMessage } from '../handleWebviewMessage';
import { CorruptCairnFileError } from '../store/errors';
import type { CairnStore } from '../store/cairnStore';
import type { Cairn } from '../../models/cairn';
import type { CairnInput } from '../../models/messages';

const INPUT: CairnInput = {
  rootPath: '/repo',
  filePath: '/repo/a.ts',
  codeSnippet: 'const a = 1;',
  lineRange: [2, 2],
  comment: 'check this',
  severity: 'high',
};

interface FakeStore {
  store: CairnStore;
  calls: CairnInput[];
}

function fakeStore(failWith?: Error): FakeStore {
  const calls: CairnInput[] = [];
  const store: CairnStore = {
    list: () => Promise.resolve([]),
    update: () => Promise.reject(new Error('not used')),
    delete: () => Promise.reject(new Error('not used')),
    add(input: CairnInput): Promise<Cairn> {
      calls.push(input);
      if (failWith) {
        return Promise.reject(failWith);
      }
      return Promise.resolve({ id: 'id-1', ...input });
    },
  };
  return { store, calls };
}

suite('handleWebviewMessage', () => {
  test('saveCairn adds once and resolves ok', async () => {
    const { store, calls } = fakeStore();
    const result = await handleWebviewMessage({ type: 'saveCairn', input: INPUT }, store);
    assert.deepStrictEqual(calls, [INPUT]);
    assert.deepStrictEqual(result, { type: 'saveResult', ok: true });
  });

  test('saveCairn passes the root path through to the store unchanged', async () => {
    const { store, calls } = fakeStore();
    const input = { ...INPUT, rootPath: '/other-root' };
    await handleWebviewMessage({ type: 'saveCairn', input }, store);
    assert.strictEqual(calls[0]?.rootPath, '/other-root');
  });

  test('saveCairn resolves error when add rejects', async () => {
    const { store } = fakeStore(new Error('disk full'));
    const result = await handleWebviewMessage({ type: 'saveCairn', input: INPUT }, store);
    assert.deepStrictEqual(result, { type: 'saveResult', ok: false, error: 'disk full' });
  });

  test('saveCairn resolves error for CorruptCairnFileError', async () => {
    const { store } = fakeStore(new CorruptCairnFileError('Cairn file is not valid JSON'));
    const result = await handleWebviewMessage({ type: 'saveCairn', input: INPUT }, store);
    assert.deepStrictEqual(result, {
      type: 'saveResult',
      ok: false,
      error: 'Cairn file is not valid JSON',
    });
  });

  test('ready resolves undefined and never touches the store', async () => {
    const { store, calls } = fakeStore();
    const result = await handleWebviewMessage({ type: 'ready' }, store);
    assert.strictEqual(result, undefined);
    assert.strictEqual(calls.length, 0);
  });

  test('changeRoot resolves undefined and never touches the store', async () => {
    const { store, calls } = fakeStore();
    const result = await handleWebviewMessage({ type: 'changeRoot' }, store);
    assert.strictEqual(result, undefined);
    assert.strictEqual(calls.length, 0);
  });

  test('cancel resolves undefined and never touches the store', async () => {
    const { store, calls } = fakeStore();
    const result = await handleWebviewMessage({ type: 'cancel' }, store);
    assert.strictEqual(result, undefined);
    assert.strictEqual(calls.length, 0);
  });
});
