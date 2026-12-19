import { describe, expect, it } from 'vitest';
import { resolvePlaygroundUrl } from './portal';

describe('resolvePlaygroundUrl', () => {
  it('routes back to port 18080 when accessed via IPv4 and keeps HTTPS domain otherwise', () => {
    expect(resolvePlaygroundUrl({ protocol: 'http:', hostname: '42.194.247.159' })).toBe(
      'http://42.194.247.159:18080/',
    );
    expect(resolvePlaygroundUrl({ protocol: 'https:', hostname: 'poker.kvlab.cn' })).toBe(
      'https://game.kvlab.cn/',
    );
    expect(resolvePlaygroundUrl({ protocol: 'http:', hostname: 'localhost' })).toBe(
      'https://game.kvlab.cn/',
    );
  });
});
