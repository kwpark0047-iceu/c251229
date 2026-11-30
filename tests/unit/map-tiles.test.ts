import { describe, expect, it } from 'vitest';
import { DEFAULT_MAP_TILES } from '@/lib/map-tiles';

describe('default map tiles', () => {
  it('uses a keyless HTTPS tile provider with correct attribution', () => {
    expect(DEFAULT_MAP_TILES.url).toBe('https://tile.openstreetmap.org/{z}/{x}/{y}.png');
    expect(DEFAULT_MAP_TILES.url).not.toContain('cartocdn');
    expect(DEFAULT_MAP_TILES.url).not.toMatch(/\{(?:apiKey|accessToken|key)\}/i);
    expect(DEFAULT_MAP_TILES.attribution).toContain('OpenStreetMap');
    expect(DEFAULT_MAP_TILES.maxZoom).toBe(19);
  });
});
