/**
 * @packageDocumentation
 * Component tests for the Resolved section and card placements in the file view.
 */
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import type { Cairn } from '@models/cairn';
import type { FileScopeView } from '@models/scope';
import { ScopeViewPanel, type CardPlacement } from '@/components/scopeView';

function cairn(id: string, extra: Partial<Cairn> = {}): Cairn {
  return {
    id,
    rootPath: '/repo',
    filePath: 'src/a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0],
    comment: `comment ${id}`,
    severity: 'normal',
    ...extra,
  };
}

const OPEN = cairn('open1');
const NEWER = cairn('res-new', { resolved: true, resolvedAt: '2026-02-02T00:00:00.000Z' });
const OLDER = cairn('res-old', {
  severity: 'critical',
  resolved: true,
  resolvedAt: '2026-01-01T00:00:00.000Z',
});

function fileView(overrides: Partial<FileScopeView> = {}): FileScopeView {
  return {
    kind: 'file',
    file: [{ severity: 'normal', cairns: [OPEN] }],
    resolved: [NEWER, OLDER],
    repo: [
      {
        absolutePath: '/repo/src/a.ts',
        rootPath: '/repo',
        filePath: 'src/a.ts',
        severities: [{ severity: 'normal', cairns: [OPEN] }],
      },
    ],
    ...overrides,
  };
}

describe('ScopeViewPanel: Resolved section', () => {
  it('shows the section with its count, in the order given', () => {
    render(<ScopeViewPanel view={fileView()} onNavigate={vi.fn()} />);
    expect(screen.getByRole('button', { name: 'Resolved (2)' })).toHaveAttribute(
      'aria-expanded',
      'true',
    );
    const comments = screen.getAllByText(/^comment /).map((el) => el.textContent);
    expect(comments).toEqual(['comment open1', 'comment res-new', 'comment res-old']);
  });

  it('is not rendered when nothing is resolved', () => {
    render(<ScopeViewPanel view={fileView({ resolved: [] })} onNavigate={vi.fn()} />);
    expect(screen.queryByRole('button', { name: /^Resolved/ })).toBeNull();
  });

  it('shows the empty hint and the section when only resolved cairns exist', () => {
    render(<ScopeViewPanel view={fileView({ file: [] })} onNavigate={vi.fn()} />);
    expect(screen.getByText('No open cairns in this file.')).toBeTruthy();
    expect(screen.getByRole('button', { name: 'Resolved (2)' })).toBeTruthy();
  });

  it('is not rendered in the Repo tab', () => {
    render(<ScopeViewPanel view={fileView()} onNavigate={vi.fn()} />);
    fireEvent.click(screen.getByRole('tab', { name: 'Repo' }));
    expect(screen.queryByRole('button', { name: /^Resolved/ })).toBeNull();
  });
});

describe('ScopeViewPanel: card placements', () => {
  it('tells renderActions where each card is shown', () => {
    const calls: [string, CardPlacement][] = [];
    render(
      <ScopeViewPanel
        view={fileView()}
        onNavigate={vi.fn()}
        renderActions={(c, placement) => {
          calls.push([c.id, placement]);
          return null;
        }}
      />,
    );
    expect(calls).toContainEqual(['open1', 'this-file']);
    expect(calls).toContainEqual(['res-new', 'resolved']);
    expect(calls).toContainEqual(['res-old', 'resolved']);

    calls.length = 0;
    fireEvent.click(screen.getByRole('tab', { name: 'Repo' }));
    expect(calls).toContainEqual(['open1', 'elsewhere']);
    expect(calls.some(([, placement]) => placement !== 'elsewhere')).toBe(false);
  });
});
