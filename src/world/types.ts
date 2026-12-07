// What a map is made of.
import type { TuneId } from '../engine/audio';
import type { Band } from '../game/clock';

export interface NpcDef {
  id: string;
  x: number;
  y: number;
  /** 0 down, 1 up, 2 left, 3 right */
  dir: number;
  look: string;
  name?: string;
  /** strolls about / turns on the spot */
  wander?: boolean;
  spin?: boolean;
  /** plain lines to say */
  talk?: string[];
  /** a story script (world/story.ts) to run instead */
  script?: string;
  /** a tamer who battles you on sight */
  trainer?: string;
  sight?: number;
  /** only there while this flag is unset / set; several flags joined with "|" mean any of them */
  hideIf?: string;
  showIf?: string;
  /** not there in a Nuzlocke (the Nanny and the Friend Desk: one Nixie an area means no eggs and no trades) */
  notNuz?: boolean;
  /** the plain lines to say instead in a Nuzlocke */
  nuzTalk?: string[];
  /** drawn as a Nixie (species id) instead of a person */
  nixie?: number;
}

export interface Warp {
  x: number;
  y: number;
  to: string;
  tx: number;
  ty: number;
  dir?: number;
  door?: boolean;
}

export interface Pickup {
  id: string;
  x: number;
  y: number;
  item: string;
  n?: number;
  /** nothing to see: lies on the ground and is found by facing it and pressing A (the ends of dead ends) */
  hidden?: boolean;
}

export interface SignDef {
  x: number;
  y: number;
  text: string;
  /** what it says instead in a Nuzlocke */
  nuz?: string;
}

export interface Trigger {
  x: number;
  y: number;
  w: number;
  h: number;
  script: string;
  /** runs only while this flag is unset */
  once?: string;
}

export interface BuildingDef {
  kind: string;
  /** top-left tile */
  x: number;
  y: number;
  /** interior map the door leads to */
  to?: string;
  /** a script to run instead of going in (locked doors, gate-keepers) */
  script?: string;
}

export interface WildSlot {
  sp: number;
  /** the light it comes out in (src/game/clock.ts); every light when missing */
  when?: Band[];
  /** level range */
  lo: number;
  hi: number;
  /** relative chance */
  w: number;
}

export interface MapDef {
  id: string;
  name: string;
  w: number;
  h: number;
  biome: string;
  tiles: Uint8Array;
  buildings: BuildingDef[];
  npcs: NpcDef[];
  warps: Warp[];
  pickups: Pickup[];
  signs: SignDef[];
  triggers: Trigger[];
  /** wild Nixies in tall grass (and everywhere on cave floors when caveWild is set) */
  wild?: WildSlot[];
  /** wild Nixies met while paddling on water */
  waterWild?: WildSlot[];
  caveWild?: boolean;
  /**
   * Soullocke only: a patch of tall grass laid over these tiles (indexes into `tiles`) when the map is loaded, and
   * what lives in it. The place is then an area of its own, so both players get one more pair out of it.
   */
  soul?: { grass: number[]; wild: WildSlot[] };
  /** a Nuzlocke only: these tiles ([index into `tiles`, tile]) are laid over the map when it is loaded */
  nuz?: [number, number][];
  music: TuneId;
  dark?: boolean;
  indoor?: boolean;
  /** maps you walk into off each edge */
  edges: { n?: string; s?: string; e?: string; w?: string };
  /** where the opening on each edge is centred (x for n/s, y for e/w) */
  gates: { n?: number; s?: number; e?: number; w?: number };
  /** 1..8 for the eight zones, 0 elsewhere */
  zone: number;
  /** battle backdrop */
  backdrop: string;
}

export function emptyMap(id: string, name: string, w: number, h: number, biome: string, fill: number): MapDef {
  return {
    id, name, w, h, biome, tiles: new Uint8Array(w * h).fill(fill), buildings: [], npcs: [], warps: [], pickups: [], signs: [], triggers: [],
    music: 'town', edges: {}, gates: {}, zone: 0, backdrop: biome,
  };
}

export const tileAt = (m: MapDef, x: number, y: number): number => (x < 0 || y < 0 || x >= m.w || y >= m.h ? -1 : m.tiles[y * m.w + x]!);
export function setTile(m: MapDef, x: number, y: number, t: number): void {
  if (x >= 0 && y >= 0 && x < m.w && y < m.h) m.tiles[y * m.w + x] = t;
}
