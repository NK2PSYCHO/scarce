/**
 * @packageDocumentation
 * Extension Host tests for `SidebarProvider.showForm`: the draft is queued until the
 * webview app posts `ready`, delivered once, and re-queued when the webview is hidden
 * or disposed.
 */
import * as assert from 'assert';
import * as vscode from 'vscode';
import { SidebarProvider } from '../sidebarProvider';
import { resolveRootChange } from '../changeRoot';
import type { CairnStore } from '../store/cairnStore';
import type { RootMemory } from '../rootMemory';
import type { CairnDraft, WebviewToExtensionMessage } from '../../models/messages';

const DRAFT: CairnDraft = {
  rootPath: '/repo',
  filePath: 'a.ts',
  codeSnippet: 'const a = 1;',
  lineRange: [2, 2],
};

const SRC_DRAFT: CairnDraft = {
  rootPath: '/repo/src',
  filePath: 'a.ts',
  codeSnippet: 'const a = 1;',
  lineRange: [2, 2],
};
const SRC_FILE = '/repo/src/a.ts';
const FILE = '/repo/a.ts';

interface FakeView {
  view: vscode.WebviewView;
  posted: unknown[];
  receive(message: WebviewToExtensionMessage): void;
  setVisible(visible: boolean): void;
  dispose(): void;
}

function fakeView(): FakeView {
  const posted: unknown[] = [];
  let onMessage: (message: WebviewToExtensionMessage) => void = () => undefined;
  let onVisibility: () => void = () => undefined;
  let onDispose: () => void = () => undefined;
  const state = { visible: true };
  const view = {
    get visible() {
      return state.visible;
    },
    webview: {
      options: {},
      html: '',
      cspSource: 'test',
      asWebviewUri: (uri: vscode.Uri) => uri,
      postMessage: (message: unknown) => {
        posted.push(message);
        return Promise.resolve(true);
      },
      onDidReceiveMessage: (cb: (message: WebviewToExtensionMessage) => void) => {
        onMessage = cb;
        return { dispose: () => undefined };
      },
    },
    onDidChangeVisibility: (cb: () => void) => {
      onVisibility = cb;
      return { dispose: () => undefined };
    },
    onDidDispose: (cb: () => void) => {
      onDispose = cb;
      return { dispose: () => undefined };
    },
  };
  return {
    view: view as unknown as vscode.WebviewView,
    posted,
    receive: (message) => onMessage(message),
    setVisible: (visible) => {
      state.visible = visible;
      onVisibility();
    },
    dispose: () => onDispose(),
  };
}

function setup(): { provider: SidebarProvider; fake: FakeView } {
  const provider = new SidebarProvider(vscode.Uri.file('/ext'), {} as unknown as CairnStore);
  const fake = fakeView();
  provider.resolveWebviewView(fake.view);
  return { provider, fake };
}

type OpenDialog = typeof vscode.window.showOpenDialog;

suite('SidebarProvider changeRoot', () => {
  const win = vscode.window as unknown as { showOpenDialog: OpenDialog };
  const original = win.showOpenDialog;
  let dialogCalls: vscode.OpenDialogOptions[] = [];
  let nextPick: vscode.Uri[] | undefined;

  function installDialogStub(): void {
    dialogCalls = [];
    nextPick = undefined;
    win.showOpenDialog = (options?: vscode.OpenDialogOptions) => {
      dialogCalls.push(options ?? {});
      return Promise.resolve(nextPick);
    };
  }

  async function readyForm(): Promise<FakeView> {
    installDialogStub();
    const { provider, fake } = setup();
    fake.receive({ type: 'ready' });
    await provider.showForm(SRC_DRAFT, SRC_FILE);
    fake.posted.length = 0;
    return fake;
  }

  async function requestChangeRoot(fake: FakeView): Promise<void> {
    fake.receive({ type: 'changeRoot' });
    await new Promise((resolve) => setImmediate(resolve));
  }

  teardown(() => {
    win.showOpenDialog = original;
  });

  test('changeRoot opens the folder picker at the current root', async () => {
    const fake = await readyForm();
    await requestChangeRoot(fake);
    assert.strictEqual(dialogCalls.length, 1);
    assert.strictEqual(dialogCalls[0]?.canSelectFolders, true);
    assert.strictEqual(dialogCalls[0]?.canSelectFiles, false);
    assert.strictEqual(dialogCalls[0]?.canSelectMany, false);
    assert.strictEqual(dialogCalls[0]?.defaultUri?.fsPath, vscode.Uri.file('/repo/src').fsPath);
  });

  test('changeRoot posts the new root and relative path when the file is inside it', async () => {
    const fake = await readyForm();
    nextPick = [vscode.Uri.file('/repo')];
    await requestChangeRoot(fake);
    assert.deepStrictEqual(fake.posted, [
      {
        type: 'changeRootResult',
        ok: true,
        rootPath: vscode.Uri.file('/repo').fsPath,
        filePath: 'src/a.ts',
      },
    ]);
  });

  test('changeRoot posts an error when the folder does not contain the file', async () => {
    const fake = await readyForm();
    nextPick = [vscode.Uri.file('/elsewhere')];
    await requestChangeRoot(fake);
    assert.deepStrictEqual(fake.posted, [
      resolveRootChange(vscode.Uri.file('/elsewhere').fsPath, SRC_FILE),
    ]);
    const posted = fake.posted[0] as { ok?: boolean };
    assert.strictEqual(posted.ok, false);
  });

  test('a cancelled picker posts nothing', async () => {
    const fake = await readyForm();
    await requestChangeRoot(fake);
    assert.strictEqual(dialogCalls.length, 1);
    assert.deepStrictEqual(fake.posted, []);
  });

  test('an accepted root becomes the picker default next time', async () => {
    const fake = await readyForm();
    nextPick = [vscode.Uri.file('/repo')];
    await requestChangeRoot(fake);
    await requestChangeRoot(fake);
    assert.strictEqual(dialogCalls[1]?.defaultUri?.fsPath, vscode.Uri.file('/repo').fsPath);
  });

  test('a rejected root keeps the previous picker default', async () => {
    const fake = await readyForm();
    nextPick = [vscode.Uri.file('/elsewhere')];
    await requestChangeRoot(fake);
    await requestChangeRoot(fake);
    assert.strictEqual(dialogCalls[1]?.defaultUri?.fsPath, vscode.Uri.file('/repo/src').fsPath);
  });

  test('changeRoot before any form is shown does nothing', async () => {
    installDialogStub();
    const { fake } = setup();
    fake.receive({ type: 'ready' });
    await requestChangeRoot(fake);
    assert.strictEqual(dialogCalls.length, 0);
    assert.deepStrictEqual(fake.posted, []);
  });
});

suite('SidebarProvider.showForm', () => {
  test('queues the draft until the webview posts ready, then delivers it', async () => {
    const { provider, fake } = setup();
    await provider.showForm(DRAFT, FILE);
    assert.deepStrictEqual(fake.posted, []);
    fake.receive({ type: 'ready' });
    await new Promise((resolve) => setImmediate(resolve));
    assert.deepStrictEqual(fake.posted, [{ type: 'showForm', draft: DRAFT }]);
  });

  test('posts immediately when the webview is already ready', async () => {
    const { provider, fake } = setup();
    fake.receive({ type: 'ready' });
    await provider.showForm(DRAFT, FILE);
    assert.deepStrictEqual(fake.posted, [{ type: 'showForm', draft: DRAFT }]);
  });

  test('a repeated ready does not resend a delivered draft', async () => {
    const { provider, fake } = setup();
    await provider.showForm(DRAFT, FILE);
    fake.receive({ type: 'ready' });
    fake.receive({ type: 'ready' });
    await new Promise((resolve) => setImmediate(resolve));
    assert.strictEqual(fake.posted.length, 1);
  });

  test('does not post after the webview is disposed', async () => {
    const { provider, fake } = setup();
    fake.receive({ type: 'ready' });
    fake.dispose();
    await provider.showForm(DRAFT, FILE);
    assert.deepStrictEqual(fake.posted, []);
  });
});

suite('SidebarProvider root memory', () => {
  const win = vscode.window as unknown as { showOpenDialog: OpenDialog };
  const original = win.showOpenDialog;
  let sets: [string, string][] = [];
  const memory: RootMemory = {
    get: () => undefined,
    set: (folder, root) => {
      sets.push([folder, root]);
      return Promise.resolve();
    },
  };

  async function changeRootWith(pick: vscode.Uri[] | undefined): Promise<void> {
    sets = [];
    win.showOpenDialog = () => Promise.resolve(pick);
    const provider = new SidebarProvider(
      vscode.Uri.file('/ext'),
      {} as unknown as CairnStore,
      memory,
    );
    const fake = fakeView();
    provider.resolveWebviewView(fake.view);
    fake.receive({ type: 'ready' });
    await provider.showForm(SRC_DRAFT, SRC_FILE, '/repo/src');
    fake.receive({ type: 'changeRoot' });
    await new Promise((resolve) => setImmediate(resolve));
  }

  teardown(() => {
    win.showOpenDialog = original;
  });

  test('saves the picked root for the workspace folder after a successful change', async () => {
    await changeRootWith([vscode.Uri.file('/repo')]);
    assert.deepStrictEqual(sets, [['/repo/src', vscode.Uri.file('/repo').fsPath]]);
  });

  test('does not save when the picked folder does not contain the file', async () => {
    await changeRootWith([vscode.Uri.file('/elsewhere')]);
    assert.deepStrictEqual(sets, []);
  });

  test('does not save when the picker is cancelled', async () => {
    await changeRootWith(undefined);
    assert.deepStrictEqual(sets, []);
  });
});

suite('SidebarProvider.refresh', () => {
  const CAIRN = {
    id: '1',
    rootPath: '/repo',
    filePath: 'a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0] as [number, number],
    comment: 'c',
    severity: 'normal' as const,
  };

  function refreshSetup(
    list: () => Promise<(typeof CAIRN)[]>,
    scope = { workspaceFolders: [] as string[], activeFile: undefined as string | undefined },
  ): { provider: SidebarProvider; fake: FakeView; listCalls: () => number } {
    let calls = 0;
    const store = {
      list: () => {
        calls++;
        return list();
      },
    } as unknown as CairnStore;
    const provider = new SidebarProvider(vscode.Uri.file('/ext'), store, undefined, () => scope);
    const fake = fakeView();
    provider.resolveWebviewView(fake.view);
    return { provider, fake, listCalls: () => calls };
  }

  const settle = () => new Promise((resolve) => setImmediate(resolve));

  test('ready posts the global view when no workspace is open', async () => {
    const { fake } = refreshSetup(() => Promise.resolve([CAIRN]));
    fake.receive({ type: 'ready' });
    await settle();
    assert.deepStrictEqual(fake.posted, [
      {
        type: 'cairnsChanged',
        view: {
          kind: 'global',
          groups: [{ rootPath: '/repo', label: 'repo', cairns: [CAIRN] }],
        },
      },
    ]);
  });

  test('refresh before ready posts nothing and does not read', async () => {
    const { provider, fake, listCalls } = refreshSetup(() => Promise.resolve([]));
    await provider.refresh();
    assert.deepStrictEqual(fake.posted, []);
    assert.strictEqual(listCalls(), 0);
  });

  test('refresh posts again, reading the file each time', async () => {
    const { provider, fake, listCalls } = refreshSetup(() => Promise.resolve([]));
    fake.receive({ type: 'ready' });
    await settle();
    await provider.refresh();
    assert.strictEqual(listCalls(), 2);
    assert.strictEqual(fake.posted.length, 2);
  });

  test('becoming visible refreshes; hiding does not', async () => {
    const { fake, listCalls } = refreshSetup(() => Promise.resolve([]));
    fake.receive({ type: 'ready' });
    await settle();
    fake.setVisible(false);
    await settle();
    assert.strictEqual(listCalls(), 1);
    fake.setVisible(true);
    await settle();
    assert.strictEqual(listCalls(), 2);
  });

  test('a read failure posts listError', async () => {
    const { fake } = refreshSetup(() => Promise.reject(new Error('corrupt')));
    fake.receive({ type: 'ready' });
    await settle();
    assert.deepStrictEqual(fake.posted, [{ type: 'listError', error: 'corrupt' }]);
  });

  test('an older, slower refresh never overwrites a newer one', async () => {
    const resolvers: ((cairns: (typeof CAIRN)[]) => void)[] = [];
    const { provider, fake } = refreshSetup(
      () => new Promise((resolve) => resolvers.push(resolve)),
    );
    fake.receive({ type: 'ready' });
    await settle();
    const second = provider.refresh();
    await settle();
    resolvers[1]?.([CAIRN]);
    await second;
    resolvers[0]?.([]);
    await settle();
    assert.strictEqual(fake.posted.length, 1);
    const posted = fake.posted[0] as { view: { groups: unknown[] } };
    assert.strictEqual(posted.view.groups.length, 1);
  });

  test('does not post after the webview is disposed', async () => {
    const { provider, fake } = refreshSetup(() => Promise.resolve([]));
    fake.receive({ type: 'ready' });
    await settle();
    fake.posted.length = 0;
    fake.dispose();
    await provider.refresh();
    assert.deepStrictEqual(fake.posted, []);
  });

  test('cancel refreshes the list', async () => {
    const { fake, listCalls } = refreshSetup(() => Promise.resolve([]));
    fake.receive({ type: 'ready' });
    await settle();
    fake.receive({ type: 'cancel' });
    await settle();
    assert.strictEqual(listCalls(), 2);
  });
});

suite('SidebarProvider navigateToCairn routing', () => {
  const CAIRN = {
    id: '1',
    rootPath: '/repo',
    filePath: 'a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0] as [number, number],
    comment: 'c',
    severity: 'normal' as const,
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  function routingSetup(folders: string[]) {
    const handedOff: unknown[] = [];
    const store = { list: () => Promise.resolve([CAIRN]) } as unknown as CairnStore;
    const provider = new SidebarProvider(
      vscode.Uri.file('/ext'),
      store,
      undefined,
      () => ({ workspaceFolders: folders, activeFile: undefined }),
      (cairn) => {
        handedOff.push(cairn);
        return Promise.resolve();
      },
    );
    const fake = fakeView();
    provider.resolveWebviewView(fake.view);
    return { fake, handedOff };
  }

  test('a cairn outside every open folder is handed off to a new window', async () => {
    const { fake, handedOff } = routingSetup([]);
    fake.receive({ type: 'navigateToCairn', id: '1' });
    await settle();
    assert.deepStrictEqual(handedOff, [CAIRN]);
  });

  test('a cairn inside an open folder is not handed off', async () => {
    const { fake, handedOff } = routingSetup(['/repo']);
    fake.receive({ type: 'navigateToCairn', id: '1' });
    await settle();
    assert.deepStrictEqual(handedOff, []);
  });
});

suite('SidebarProvider deleteCairn', () => {
  const CAIRN = {
    id: '1',
    rootPath: '/repo',
    filePath: 'a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0] as [number, number],
    comment: 'c',
    severity: 'normal' as const,
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  function deleteSetup(confirm: boolean) {
    const deleted: string[] = [];
    const confirmed: string[] = [];
    let cairns = [CAIRN];
    const store = {
      list: () => Promise.resolve(cairns),
      delete: (id: string) => {
        deleted.push(id);
        cairns = [];
        return Promise.resolve(CAIRN);
      },
    } as unknown as CairnStore;
    const provider = new SidebarProvider(
      vscode.Uri.file('/ext'),
      store,
      undefined,
      () => ({ workspaceFolders: ['/repo'], activeFile: undefined }),
      undefined,
      (cairn) => {
        confirmed.push(cairn.id);
        return Promise.resolve(confirm);
      },
    );
    const fake = fakeView();
    provider.resolveWebviewView(fake.view);
    fake.receive({ type: 'ready' });
    return { fake, deleted, confirmed };
  }

  test('a confirmed delete removes the cairn and pushes the refreshed view', async () => {
    const { fake, deleted, confirmed } = deleteSetup(true);
    await settle();
    fake.receive({ type: 'deleteCairn', id: '1' });
    await settle();
    assert.deepStrictEqual(confirmed, ['1']);
    assert.deepStrictEqual(deleted, ['1']);
    assert.deepStrictEqual(fake.posted[fake.posted.length - 1], {
      type: 'cairnsChanged',
      view: { kind: 'repo', files: [] },
    });
  });

  test('a declined delete leaves the cairn in place', async () => {
    const { fake, deleted, confirmed } = deleteSetup(false);
    await settle();
    fake.receive({ type: 'deleteCairn', id: '1' });
    await settle();
    assert.deepStrictEqual(confirmed, ['1']);
    assert.deepStrictEqual(deleted, []);
    const last = fake.posted[fake.posted.length - 1] as { view: { files: unknown[] } };
    assert.strictEqual(last.view.files.length, 1);
  });
});

suite('SidebarProvider resolveCairn', () => {
  const CAIRN = {
    id: '1',
    rootPath: '/repo',
    filePath: 'a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0] as [number, number],
    comment: 'c',
    severity: 'normal' as const,
  };
  const settle = () => new Promise((resolve) => setTimeout(resolve, 20));

  function resolveSetup(cairn: typeof CAIRN & { resolved?: boolean }) {
    const updates: { id: string; patch: { resolved?: boolean; resolvedAt?: string } }[] = [];
    const store = {
      list: () => Promise.resolve([cairn]),
      update: (id: string, patch: { resolved?: boolean; resolvedAt?: string }) => {
        updates.push({ id, patch });
        return Promise.resolve(cairn);
      },
    } as unknown as CairnStore;
    const provider = new SidebarProvider(vscode.Uri.file('/ext'), store, undefined, () => ({
      workspaceFolders: ['/repo'],
      activeFile: undefined,
    }));
    const fake = fakeView();
    provider.resolveWebviewView(fake.view);
    fake.receive({ type: 'ready' });
    return { fake, updates };
  }

  test('resolve patches resolved and resolvedAt, then refreshes', async () => {
    const { fake, updates } = resolveSetup(CAIRN);
    await settle();
    fake.receive({ type: 'resolveCairn', id: '1' });
    await settle();
    assert.strictEqual(updates.length, 1);
    assert.strictEqual(updates[0]?.id, '1');
    assert.strictEqual(updates[0]?.patch.resolved, true);
    assert.match(updates[0]?.patch.resolvedAt ?? '', /^\d{4}-\d{2}-\d{2}T.*Z$/);
    assert.strictEqual(fake.posted.length, 2);
  });

  test('an already resolved cairn is not written again', async () => {
    const { fake, updates } = resolveSetup({ ...CAIRN, resolved: true });
    await settle();
    fake.receive({ type: 'resolveCairn', id: '1' });
    await settle();
    assert.deepStrictEqual(updates, []);
  });
});
