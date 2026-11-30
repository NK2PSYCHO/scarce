/**
 * @packageDocumentation
 * Tests for the delete flow: confirm, delete, and every failure path.
 */
import * as assert from 'assert';
import { deleteCairnFlow } from '../deleteCairn';
import { CairnNotFoundError } from '../store/errors';
import type { CairnStore } from '../store/cairnStore';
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

interface Options {
  cairns?: Cairn[];
  confirm?: boolean;
  deleteError?: Error;
  listError?: Error;
}

function setup(options: Options = {}) {
  const deleted: string[] = [];
  const warnings: string[] = [];
  const confirmed: Cairn[] = [];
  const store: CairnStore = {
    list: () =>
      options.listError
        ? Promise.reject(options.listError)
        : Promise.resolve(options.cairns ?? [CAIRN]),
    add: () => Promise.reject(new Error('not used')),
    update: () => Promise.reject(new Error('not used')),
    delete(id) {
      deleted.push(id);
      return options.deleteError ? Promise.reject(options.deleteError) : Promise.resolve(CAIRN);
    },
  };
  const deps = {
    store,
    confirm: (cairn: Cairn) => {
      confirmed.push(cairn);
      return Promise.resolve(options.confirm ?? true);
    },
    warn: (message: string) => {
      warnings.push(message);
    },
  };
  return { deps, deleted, warnings, confirmed };
}

suite('deleteCairnFlow', () => {
  test('a confirmed delete removes the cairn without a warning', async () => {
    const { deps, deleted, warnings, confirmed } = setup();
    await deleteCairnFlow('c1', deps);
    assert.deepStrictEqual(confirmed, [CAIRN]);
    assert.deepStrictEqual(deleted, ['c1']);
    assert.deepStrictEqual(warnings, []);
  });

  test('a declined delete changes nothing and stays silent', async () => {
    const { deps, deleted, warnings } = setup({ confirm: false });
    await deleteCairnFlow('c1', deps);
    assert.deepStrictEqual(deleted, []);
    assert.deepStrictEqual(warnings, []);
  });

  test('an unknown id warns and never asks for confirmation', async () => {
    const { deps, deleted, warnings, confirmed } = setup({ cairns: [] });
    await deleteCairnFlow('c1', deps);
    assert.deepStrictEqual(confirmed, []);
    assert.deepStrictEqual(deleted, []);
    assert.match(warnings[0] ?? '', /no longer exists/);
  });

  test('a cairn removed after confirming warns that it is gone', async () => {
    const { deps, warnings } = setup({ deleteError: new CairnNotFoundError('c1') });
    await deleteCairnFlow('c1', deps);
    assert.match(warnings[0] ?? '', /no longer exists/);
  });

  test('another store failure warns with the reason', async () => {
    const { deps, warnings } = setup({ deleteError: new Error('disk full') });
    await deleteCairnFlow('c1', deps);
    assert.match(warnings[0] ?? '', /could not delete the cairn\. disk full/);
  });

  test('a list failure warns and deletes nothing', async () => {
    const { deps, deleted, warnings } = setup({ listError: new Error('corrupt') });
    await deleteCairnFlow('c1', deps);
    assert.deepStrictEqual(deleted, []);
    assert.match(warnings[0] ?? '', /corrupt/);
  });
});
