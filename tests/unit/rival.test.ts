// Trent (world/trainers.ts rivalTeam): after the first fight, four Nixies of the styles that beat the styles that
// beat the zone he is met in, and never a family he has fielded before.
import { describe, expect, it } from 'vitest';
import { species } from '../../src/data/species';
import { STYLES } from '../../src/data/styles';
import { ZONES, baseTrainer, rivalStyles, setRivalStarter } from '../../src/world/trainers';

const MEETINGS = [['rival2', 2], ['rival3', 4], ['rival4', 7], ['rival5', 9]] as const;

describe('Trent', () => {
  it('counters the counters: in a Spiker zone, the styles that beat Mystics, Venom and Sluggers', () => {
    expect(STYLES.spiker.beatenBy).toEqual(['mystic', 'venom', 'slugger']);
    expect(rivalStyles(4).slice(0, 4).sort()).toEqual(['flurry', 'mystic', 'saboteur', 'trickster']);
    for (const [, zone] of MEETINGS) {
      const own = ZONES[zone]!.style;
      const theirs = new Set(STYLES[own].beatenBy.flatMap((p) => STYLES[p].beatenBy));
      expect(new Set(rivalStyles(zone))).toEqual(theirs);
    }
  });

  it('fields four every time, of those styles, the most needed one his strongest, and no family twice', () => {
    const seen = new Set<number>();
    for (const [id, zone] of MEETINGS) {
      const team = baseTrainer(id).team;
      expect(team).toHaveLength(4);
      const styles = rivalStyles(zone);
      for (const t of team) expect(styles).toContain(species(t.sp).style);
      expect(species(team[team.length - 1]!.sp).style).toBe(styles[0]);
      for (const t of team) {
        expect(seen.has(species(t.sp).line), species(t.sp).name).toBe(false);
        seen.add(species(t.sp).line);
      }
    }
  });

  it('the starter that beats yours is only his in the first fight', () => {
    const later = MEETINGS.map(([id]) => JSON.stringify(baseTrainer(id).team));
    setRivalStarter(1);
    expect(baseTrainer('rival1').team[0]!.sp).toBe(4);
    setRivalStarter(4);
    expect(baseTrainer('rival1').team[0]!.sp).toBe(7);
    expect(MEETINGS.map(([id]) => JSON.stringify(baseTrainer(id).team))).toEqual(later);
  });
});
