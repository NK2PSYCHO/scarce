/**
 * @packageDocumentation
 * App-level tests for card click behavior: the snippet expands without
 * navigating, the rest of the card navigates once, and buttons never navigate.
 */
import { describe, expect, it, vi } from 'vitest';
import { act, fireEvent, render, screen, within } from '@testing-library/react';
import type { Cairn } from '@models/cairn';
import type { ExtensionClient } from '@/lib/extensionClient';
import App from '@/app';

const LONG = 'one\ntwo\nthree\nfour\nfive';

const OPEN: Cairn = {
  id: 'c1',
  rootPath: '/repo',
  filePath: 'src/a.ts',
  codeSnippet: LONG,
  lineRange: [0, 4],
  comment: 'open comment',
  severity: 'normal',
};

const DONE: Cairn = {
  ...OPEN,
  id: 'c2',
  lineRange: [9, 13],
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
    repo: [],
  },
};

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
  act(() => {
    window.dispatchEvent(new MessageEvent('message', { data: VIEW }));
  });
  return client;
}

const openCard = () => screen.getByRole('article', { name: 'Cairn in src/a.ts, Lines 1–5' });
const doneCard = () => screen.getByRole('article', { name: 'Cairn in src/a.ts, Lines 10–14' });

describe.each([
  ['an open cairn', openCard, 'c1', 'open comment'],
  ['a resolved cairn', doneCard, 'c2', 'done comment'],
])('App click behavior on %s', (_name, card, id, comment) => {
  it('expands the snippet without navigating, then collapses it', () => {
    const client = setup();
    const snippet = within(card()).getByRole('button', { expanded: false });

    fireEvent.click(snippet);
    expect(snippet.getAttribute('aria-expanded')).toBe('true');
    expect(snippet.textContent).toContain('five');
    expect(client.navigateToCairn).not.toHaveBeenCalled();

    fireEvent.click(snippet);
    expect(snippet.getAttribute('aria-expanded')).toBe('false');
    expect(client.navigateToCairn).not.toHaveBeenCalled();
  });

  it('navigates once when the comment is clicked', () => {
    const client = setup();
    fireEvent.click(within(card()).getByText(comment));
    expect(client.navigateToCairn).toHaveBeenCalledExactlyOnceWith(id);
  });

  it('navigates once when the card background is clicked', () => {
    const client = setup();
    fireEvent.click(card());
    expect(client.navigateToCairn).toHaveBeenCalledExactlyOnceWith(id);
  });
});

describe('App click behavior on action buttons', () => {
  it.each(['Edit', 'Resolve', 'Delete'])('%s on an open cairn never navigates', (label) => {
    const client = setup();
    fireEvent.click(within(openCard()).getByRole('button', { name: label }));
    expect(client.navigateToCairn).not.toHaveBeenCalled();
  });

  it('Remove on a resolved cairn never navigates', () => {
    const client = setup();
    fireEvent.click(within(doneCard()).getByRole('button', { name: 'Remove' }));
    expect(client.navigateToCairn).not.toHaveBeenCalled();
  });
});
