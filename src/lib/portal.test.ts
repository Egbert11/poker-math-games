import { describe, expect, it } from 'vitest';
import { PLAYGROUND_URL, resolvePlaygroundUrl } from './portal';

describe('resolvePlaygroundUrl', () => {
  it('returns the canonical HTTPS playground URL', () => {
    expect(PLAYGROUND_URL).toBe('https://game.kvlab.cn/');
    expect(resolvePlaygroundUrl()).toBe('https://game.kvlab.cn/');
  });
});
