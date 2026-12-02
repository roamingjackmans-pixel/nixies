// The people's walk: a step is one foot, the next step is the other, and every look has it in all four directions.
import { describe, expect, it } from 'vitest';
import { CH_H, CH_W, LOOKS, drawChar } from '../../src/art/chars';
import { hex, type Raster } from '../../src/art/raster';

const SHOE = hex('#383038');
const looks = Object.entries(LOOKS);
const same = (a: Raster, b: Raster): boolean => a.px.every((c, i) => c === b.px[i]);
/** the columns of one row that hold a shoe */
const shoes = (r: Raster, y: number): number[] => [...Array(CH_W).keys()].filter((x) => r.get(x, y) === SHOE);

describe('the walk cycle', () => {
  it('has three different frames in every direction, for every look', () => {
    for (const [name, look] of looks)
      for (let dir = 0; dir < 4; dir++) {
        const [stand, a, b] = [0, 1, 2].map((f) => drawChar(look, dir, f)) as [Raster, Raster, Raster];
        expect(same(stand, a), `${name} dir ${dir}: step 1 is the standing frame`).toBe(false);
        expect(same(stand, b), `${name} dir ${dir}: step 2 is the standing frame`).toBe(false);
        expect(same(a, b), `${name} dir ${dir}: both steps are the same picture`).toBe(false);
      }
  });

  it('walks right as the mirror image of walking left', () => {
    for (const [name, look] of looks)
      for (let f = 0; f < 3; f++) expect(same(drawChar(look, 3, f), drawChar(look, 2, f).flipX()), `${name} frame ${f}`).toBe(true);
  });

  it('seen from the front or the back, plants one foot and then the other', () => {
    for (const [name, look] of looks)
      for (const dir of [0, 1]) {
        const [stand, a, b] = [0, 1, 2].map((f) => drawChar(look, dir, f)) as [Raster, Raster, Raster];
        const at = `${name} dir ${dir}`;
        // standing: both feet on the ground
        expect(shoes(stand, 18).some((x) => x < 8) && shoes(stand, 18).some((x) => x >= 8), at).toBe(true);
        // a step: only one foot down there, the other lifted a row; the next step has them the other way round
        expect(shoes(a, 18).length, at).toBeGreaterThan(0);
        expect(shoes(a, 18).every((x) => x < 8), `${at}: step 1 plants the left of the picture`).toBe(true);
        expect(shoes(b, 18).every((x) => x >= 8), `${at}: step 2 plants the right of the picture`).toBe(true);
        // from the hips down the two steps mirror each other
        const m = a.flipX();
        for (let y = 16; y < CH_H; y++) for (let x = 0; x < CH_W; x++) expect(b.get(x, y), `${at} at ${x},${y}`).toBe(m.get(x, y));
      }
  });

  it('seen from the side, leads with the near leg and then with the far one', () => {
    for (const [name, look] of looks) {
      const [stand, a, b] = [0, 1, 2].map((f) => drawChar(look, 2, f)) as [Raster, Raster, Raster];
      // the stride reaches further forward and back than the feet do when standing
      const reach = (r: Raster): number => Math.max(...[17, 18].map((y) => shoes(r, y).length ? Math.max(...shoes(r, y)) - Math.min(...shoes(r, y)) : 0));
      const first = (r: Raster): number => Math.min(...shoes(r, 18));
      const last = (r: Raster): number => Math.max(...shoes(r, 17), ...shoes(r, 18));
      expect(last(a) - first(a), name).toBeGreaterThan(reach(stand));
      // the leading shin: the near leg (the trousers' own colour) on one step, the far, darker leg on the next
      expect(a.get(4, 17), name).toBe(hex(look.bottom));
      expect(b.get(4, 17), name).not.toBe(hex(look.bottom));
      expect(b.get(4, 17), name).not.toBe(0);
      // the same stride both times: below the hips the two steps cover exactly the same pixels
      for (let y = 16; y < CH_H; y++) for (let x = 0; x < CH_W; x++) expect(!a.get(x, y), `${name} at ${x},${y}`).toBe(!b.get(x, y));
    }
  });
});
