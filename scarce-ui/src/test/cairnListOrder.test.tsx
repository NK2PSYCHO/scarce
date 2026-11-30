import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import type { Cairn, CairnSeverity } from '@models/cairn';
import { CairnList } from '@/components/cairnList';

function cairn(id: string, severity: CairnSeverity): Cairn {
  return {
    id,
    rootPath: '/repo',
    filePath: 'src/a.ts',
    codeSnippet: 'x',
    lineRange: [0, 0],
    comment: `comment ${id}`,
    severity,
  };
}

const order = () => screen.getAllByText(/^comment /).map((el) => el.textContent);

describe('CairnList order', () => {
  const cairns = [cairn('r1', 'normal'), cairn('r2', 'critical')];

  it('sorts by severity by default', () => {
    render(<CairnList cairns={cairns} onNavigate={vi.fn()} />);
    expect(order()).toEqual(['comment r2', 'comment r1']);
  });

  it('keeps the given order with keepOrder', () => {
    render(<CairnList cairns={cairns} onNavigate={vi.fn()} keepOrder />);
    expect(order()).toEqual(['comment r1', 'comment r2']);
  });
});
