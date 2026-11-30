import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Cairn } from '@models/cairn';
import type { ExtensionClient } from '@/lib/extensionClient';
import App from '@/app';

const OPEN: Cairn = {
  id: 'c1',
  rootPath: '/repo',
  filePath: 'src/a.ts',
  codeSnippet: 'const a = 1;',
  lineRange: [0, 0],
  comment: 'open comment',
  severity: 'normal',
};

const DONE: Cairn = {
  ...OPEN,
  id: 'c2',
  lineRange: [4, 5],
  comment: 'done comment',
  resolved: true,
  resolvedAt: '2026-02-02T00:00:00.000Z',
};

const VIEW = {
  type: 'cairnsChanged',
  view: {
    kind: 'file',
    file: [{ severity: 'normal', cairns: [OPEN] }],
    resolved: [DONE],
    repo: [
      {
        absolutePath: '/repo/src/a.ts',
        rootPath: '/repo',
        filePath: 'src/a.ts',
        severities: [{ severity: 'normal', cairns: [OPEN] }],
      },
    ],
  },
};

function post(data: unknown) {
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data }));
  });
}

function setup() {
  const client = {
    saveCairn: vi.fn(),
    cancel: vi.fn(),
    ready: vi.fn(),
    changeRoot: vi.fn(),
    navigateToCairn: vi.fn(),
    updateCairn: vi.fn(),
    deleteCairn: vi.fn(),
    resolveCairn: vi.fn(),
  } satisfies ExtensionClient;
  render(<App client={client} />);
  post(VIEW);
  return client;
}

const openCard = () => screen.getByRole('article', { name: 'Cairn in src/a.ts, Line 1' });
const doneCard = () => screen.getByRole('article', { name: /Lines 5/ });

describe('App resolve flow', () => {
  it('an open cairn in This file has Edit, Resolve and Delete', () => {
    setup();
    const card = within(openCard());
    expect(card.getByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(card.getByRole('button', { name: 'Resolve' })).toBeTruthy();
    expect(card.getByRole('button', { name: 'Delete' })).toBeTruthy();
  });

  it('a resolved cairn has only Remove', () => {
    setup();
    const card = within(doneCard());
    expect(card.getByRole('button', { name: 'Remove' })).toBeTruthy();
    expect(card.queryByRole('button', { name: 'Edit' })).toBeNull();
    expect(card.queryByRole('button', { name: 'Resolve' })).toBeNull();
    expect(card.queryByRole('button', { name: 'Delete' })).toBeNull();
  });

  it('Resolve asks the extension to resolve, without navigating', () => {
    const client = setup();
    fireEvent.click(within(openCard()).getByRole('button', { name: 'Resolve' }));
    expect(client.resolveCairn).toHaveBeenCalledExactlyOnceWith('c1');
    expect(client.navigateToCairn).not.toHaveBeenCalled();
  });

  it('Remove sends the same delete message as Delete', () => {
    const client = setup();
    fireEvent.click(within(doneCard()).getByRole('button', { name: 'Remove' }));
    expect(client.deleteCairn).toHaveBeenCalledExactlyOnceWith('c2');
    expect(client.navigateToCairn).not.toHaveBeenCalled();
  });

  it('the Repo tab has Edit and Delete but no Resolve or Resolved section', () => {
    setup();
    fireEvent.click(screen.getByRole('tab', { name: 'Repo' }));
    expect(screen.getByRole('button', { name: 'Edit' })).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Resolve' })).toBeNull();
    expect(screen.queryByRole('button', { name: /^Resolved/ })).toBeNull();
  });
});
