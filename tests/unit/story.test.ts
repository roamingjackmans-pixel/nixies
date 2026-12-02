// The story's words: every line the story scripts, the opening, the route tamers' zone talk and the credits say is in
// letters the pixel font has, and the arc's key beats are where the story needs them.
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { hasGlyph } from '../../src/engine/font';

/** every quoted string in a source file ('...', "...", `...` without its ${...} parts) */
function strings(file: string): string[] {
  const src = readFileSync(file, 'utf8');
  const out: string[] = [];
  const re = /'((?:[^'\\\n]|\\.)*)'|`((?:[^`\\]|\\.)*)`/g;
  for (let m = re.exec(src); m; m = re.exec(src)) {
    const s = (m[1] ?? m[2] ?? '').replace(/\$\{[^}]*\}/g, '').replace(/\\(.)/g, '$1');
    // only sentences: skip ids, keys and code
    if (/\s/.test(s) && /[a-z]/i.test(s) && !/^[\w./-]+$/.test(s)) out.push(s);
  }
  return out;
}

describe('the story', () => {
  const files = ['src/world/story.ts', 'src/world/trainers.ts', 'src/world/maps.ts', 'src/scenes/title.ts', 'src/data/flavor.ts', 'src/data/items.ts', 'src/scenes/daycare.ts', 'src/data/breeding.ts'];

  it('uses only letters the pixel font has', () => {
    // it does read the lines (a broken pattern would find none and pass)
    expect(strings('src/world/story.ts').length).toBeGreaterThan(80);
    expect(strings('src/data/flavor.ts').length).toBeGreaterThan(200);
    for (const f of files)
      for (const s of strings(f)) for (const ch of s) expect(hasGlyph(ch), `${f}: "${ch}" in "${s}"`).toBe(true);
  });

  it('has its turning points: the Lanyard, the reveal, the deadline, and the switch-off', () => {
    const story = readFileSync('src/world/story.ts', 'utf8');
    const title = readFileSync('src/scenes/title.ts', 'utf8');
    // the start plants it, Sharon tells you, Fennimore finds your comment, Brock hands back your badge, Phyllis sets the clock
    expect(title).toContain('something called Lanyard');
    expect(story).toContain('"Read" became "write."');
    expect(story).toContain('placeholder, fix later');
    expect(story).toContain('Your old staff badge');
    expect(story).toContain('On Thursday night the League championship goes out live');
    // and the end: your badge, your line, your fix
    expect(story).toContain('LEAD ENGINEER, PROJECT LANYARD');
    expect(story).toContain("setFlag('engineOff')");
  });
});
