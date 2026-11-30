import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen } from '@testing-library/react';
import type { Cairn } from '@models/cairn';
import type { ExtensionClient } from '@/lib/extensionClient';
import App from '@/app';

const CAIRN: Cairn = {
  id: 'c1',
  rootPath: '/repo',
  filePath: 'src/a.ts',
  codeSnippet: 'const a = 1;',
  lineRange: [0, 0],
  comment: 'old comment',
  severity: 'normal',
};

const VIEW = {
  type: 'cairnsChanged',
  view: {
    kind: 'repo',
    files: [
      {
        absolutePath: '/repo/src/a.ts',
        rootPath: '/repo',
        filePath: 'src/a.ts',
        severities: [{ severity: 'normal', cairns: [CAIRN] }],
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

describe('App delete flow', () => {
  it('Delete asks the extension to delete, without navigating or opening the form', () => {
    const client = setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));

    expect(client.deleteCairn).toHaveBeenCalledTimes(1);
    expect(client.deleteCairn).toHaveBeenCalledWith('c1');
    expect(client.navigateToCairn).not.toHaveBeenCalled();
    expect(screen.queryByLabelText('Comment')).toBeNull();
  });

  it('keeps the cairn until the extension pushes the next view', () => {
    setup();
    fireEvent.click(screen.getByRole('button', { name: 'Delete' }));
    expect(screen.getByRole('button', { name: 'Delete' })).toBeTruthy();

    post({ type: 'cairnsChanged', view: { kind: 'repo', files: [] } });
    expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
    expect(screen.getByText('No cairns in this repo yet.')).toBeTruthy();
  });
});
