import { describe, expect, it, vi } from 'vitest';
import { createExtensionClient } from '@/lib/extensionClient';

describe('extension client: deleteCairn', () => {
  it('posts deleteCairn with the id', () => {
    const postMessage = vi.fn();
    createExtensionClient({ postMessage }).deleteCairn('c1');
    expect(postMessage).toHaveBeenCalledWith({ type: 'deleteCairn', id: 'c1' });
  });
});
