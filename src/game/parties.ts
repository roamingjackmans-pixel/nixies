// Saved parties (2026-12-07). Ten teams kept at the Play Pen, each a name and up to four Nixies (by uid). One of
// them is the party you walk with: its Nixies are `Save.party` itself, so catching, evolving, reordering and Play Pen
// swaps change it as they always did, and its own list of uids is only brought up to date when you switch away.
// A Nixie can be in several saved parties. Nothing here is drawn: the screens are in src/scenes/town.ts.
import { heal, nameOf } from './calc';
import { theirKin } from './soul';
import { PARTIES, PARTY_MAX, PARTY_NAME_MAX, cleanParties, familyOf, kin, kinText, type Save } from './state';
import type { Nixie } from './types';

/** where a Nixie of a saved party is now */
export type Seat = { n: Nixie; at: 'party' | 'pen' | 'daycare' };

/** what a saved party is called: its own name, or "Party 3" */
export function partyName(s: Save, k: number): string {
  return s.parties[k]?.name || `Party ${k + 1}`;
}

/** where the Nixie with this uid is: the party, the Play Pen or the Daycare (eggs are not anybody's yet) */
export function findNixie(s: Save, uid: string): Seat | null {
  const p = s.party.find((n) => n.uid === uid);
  if (p) return { n: p, at: 'party' };
  const q = s.pen.find((n) => n.uid === uid);
  if (q) return { n: q, at: 'pen' };
  const d = s.daycare.pair.find((n) => n.uid === uid);
  return d ? { n: d, at: 'daycare' } : null;
}

/**
 * Brings the saved parties up to date: the active one is the party as it is, and a Nixie that is no longer in the
 * save (traded, let go, laid to rest) leaves every saved party it was in. One at the Daycare stays listed.
 */
export function tidyParties(s: Save): void {
  if (s.parties?.length !== PARTIES) s.parties = cleanParties(s.parties, s.party);
  if (!Number.isInteger(s.active) || s.active < 0 || s.active >= PARTIES) s.active = 0;
  const here = new Set([...s.party, ...s.pen, ...s.daycare.pair].map((n) => n.uid));
  for (const [k, p] of s.parties.entries()) {
    if (k === s.active) p.uids = s.party.map((n) => n.uid);
    else p.uids = [...new Set(p.uids)].filter((u) => here.has(u)).slice(0, PARTY_MAX);
  }
}

/** the Nixies of a saved party, where each one is now (the active one: the party itself) */
export function seats(s: Save, k: number): Seat[] {
  if (k === s.active) return s.party.map((n) => ({ n, at: 'party' as const }));
  return (s.parties[k]?.uids ?? []).map((u) => findNixie(s, u)).filter((x): x is Seat => !!x);
}

/**
 * how many Nixies a party must have to be the one you walk with: four, or one of every family you have if fewer
 * (not counting those `blocked` from the party: in a Soullocke, the ones still waiting for their soul partners)
 */
export function seatsNeeded(s: Save, blocked: (n: Nixie) => string = () => ''): number {
  return Math.min(PARTY_MAX, new Set([...s.party, ...s.pen].filter((n) => !n.dead && !blocked(n)).map(familyOf)).size);
}

const NUMBER = ['no', 'one', 'two', 'three', 'four'];

/**
 * Why saved party k cannot be made the one you walk with ('' if it can). `blocked` adds a reason of the caller's
 * own for a Nixie (a Soullocke's: its soul partner is not there yet).
 */
export function whyNotActive(s: Save, k: number, blocked: (n: Nixie) => string = () => ''): string {
  if (k === s.active) return `${partyName(s, k)} is already your party.`;
  const list = seats(s, k);
  for (const { n, at } of list) {
    if (n.dead) return `${nameOf(n)} has died. Put another in its place in ${partyName(s, k)} first.`;
    if (at === 'daycare') return `${nameOf(n)} is staying at the Daycare.`;
    const why = blocked(n);
    if (why) return why;
  }
  const team = list.map((x) => x.n);
  for (const n of team) {
    const k = kin(team.slice(0, team.indexOf(n)), n);
    if (k) return `${nameOf(k)} and ${nameOf(n)} are one family. A team takes one of each family.`;
  }
  // Soullocke: the partner fields the same areas, so their Nixies from there must be of different families too
  if (s.soul) {
    const areas = team.map((n) => n.area ?? '');
    for (const a of areas) {
      const b = a ? theirKin(s.soul, areas, a) : undefined;
      if (b) return `${s.soul.partner?.name ?? 'Your partner'}'s Nixies from two of these areas are one family. A team takes one of each family.`;
    }
  }
  const need = seatsNeeded(s, blocked);
  if (!list.length && need) return `${partyName(s, k)} has nobody in it yet. Press A to choose its Nixies.`;
  if (list.length < need) return `${partyName(s, k)} needs ${NUMBER[need]} Nixies. A party is always four once you have four.`;
  return '';
}

/**
 * Makes saved party k the one you walk with (check `whyNotActive` first). Its Nixies come out of the Play Pen in its
 * order; the party's others go into the pen, rested (not in the League, `rest` false: a team swapped out keeps its
 * wounds, so swapping back and forth heals nobody). Returns the dead who left the party (Nuzlocke): they do not go to
 * the pen, and the caller lays them to rest.
 */
export function makeActive(s: Save, k: number, rest = true): Nixie[] {
  tidyParties(s);
  const next = seats(s, k).map((x) => x.n);
  const leaving = s.party.filter((n) => !next.includes(n));
  const dead: Nixie[] = [];
  // the arrays are changed in place: a scene may be holding on to them
  const pen = s.pen.filter((n) => !next.includes(n));
  for (const n of leaving) {
    if (n.dead) dead.push(n);
    else {
      if (rest) heal(n);
      pen.push(n);
    }
  }
  s.pen.splice(0, s.pen.length, ...pen);
  s.party.splice(0, s.party.length, ...next);
  s.active = k;
  tidyParties(s);
  return dead;
}

/**
 * Puts Nixie n into seat i of saved party k (not the active one: that is edited with the Play Pen's swaps). Past the
 * last seat it joins at the end; already in the party, it changes places with whoever is in seat i. Returns why not
 * ('' when it went in): one of its family is in the party already, and would not be the one it replaces.
 */
export function setSeat(s: Save, k: number, i: number, n: Nixie): string {
  const p = s.parties[k];
  if (!p || k === s.active) return '';
  const was = p.uids.indexOf(n.uid);
  if (was >= 0) {
    if (i >= p.uids.length) return '';
    [p.uids[was], p.uids[i]] = [p.uids[i]!, n.uid];
    return '';
  }
  const team = seats(s, k).map((x) => x.n);
  const out = i < p.uids.length ? findNixie(s, p.uids[i]!)?.n : undefined;
  const fam = kin(team, n, out);
  if (fam) return kinText(n, fam, partyName(s, k));
  if (i < p.uids.length) p.uids[i] = n.uid;
  else if (p.uids.length < PARTY_MAX) p.uids.push(n.uid);
  return '';
}

/** takes seat i of saved party k out (not the active one, which is never left short) */
export function clearSeat(s: Save, k: number, i: number): void {
  if (k !== s.active) s.parties[k]?.uids.splice(i, 1);
}

/** saved party k (not the active one) gets the living Nixies of the party you walk with, in its order */
export function fillFromParty(s: Save, k: number): void {
  const p = s.parties[k];
  if (p && k !== s.active) p.uids = s.party.filter((n) => !n.dead).map((n) => n.uid);
}

/** renames saved party k ('' or its own default gives it back "Party n") */
export function renameParty(s: Save, k: number, name: string): void {
  const p = s.parties[k];
  if (!p) return;
  const v = name.replace(/[^\x20-\x7e]/g, '').trim().slice(0, PARTY_NAME_MAX);
  p.name = v === `Party ${k + 1}` ? '' : v;
}
