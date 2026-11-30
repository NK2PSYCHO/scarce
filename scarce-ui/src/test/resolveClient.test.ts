import { describe, expect, it, vi } from 'vitest';
import { createExtensionClient } from '@/lib/extensionClient';

describe('extension client: resolveCairn', () => {
  it('posts resolveCairn with the id', () => {
    const postMessage = vi.fn();
    createExtensionClient({ postMessage }).resolveCairn('c1');
    expect(postMessage).toHaveBeenCalledWith({ type: 'resolveCairn', id: 'c1' });
  });
});
