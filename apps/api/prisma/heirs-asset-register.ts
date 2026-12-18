/**
 * Heirs Garden asset register, from the Heirs project budget (HEIRS_PROJECT_ORIGINAL.xlsx, 24 July 2017):
 * 7 building types, 112 blocks, 344 units. Blocks carry virtue names; the MD can rename them in the app.
 */
export const HEIRS_ASSET_TYPES = [
  // code, name from the sheet, sales product slug, naming, units/block, blocks, GFA per block (m²), cost per m² (NGN)
  { code: "FL", name: "Block of flats (3 B/R)", product: "apartments", blockSuffix: "Block", unitWord: "Flat", unitsPerBlock: 6, blocks: 18, gfaPerBlock: 1320, costPerSqm: 100000, first: "Harmony" },
  { code: "TR", name: "Terrace block (3 B/R + maid's room)", product: "terrace", blockSuffix: "Terrace", unitWord: "House", unitsPerBlock: 6, blocks: 8, gfaPerBlock: 1980, costPerSqm: 100000, first: "Faith" },
  { code: "PH", name: "Penthouse block (5 B/R)", product: "penthouse", blockSuffix: "Heights", unitWord: "Penthouse", unitsPerBlock: 2, blocks: 8, gfaPerBlock: 1637.5, costPerSqm: 100000, first: "Glory" },
  { code: "TH", name: "Town house (4 B/R)", product: "town-house", blockSuffix: "Court", unitWord: "House", unitsPerBlock: 4, blocks: 20, gfaPerBlock: 1200, costPerSqm: 100000, first: "Hope" },
  { code: "SD", name: "Semi-detached duplex (3 B/R)", product: "semi-detached-duplex", blockSuffix: "Duplex", unitWord: "House", unitsPerBlock: 2, blocks: 34, gfaPerBlock: 800, costPerSqm: 100000, first: "Peace" },
  { code: "DA", name: "Detached duplex (4 B/R), type A", product: "4-bed-detached-duplex", blockSuffix: "Villa", unitWord: "Villa", unitsPerBlock: 1, blocks: 14, gfaPerBlock: 620, costPerSqm: 100000, first: "Mercy" },
  { code: "DB", name: "Detached duplex (4 B/R), type B", product: "4-bed-detached-duplex", blockSuffix: "Villa", unitWord: "Villa", unitsPerBlock: 1, blocks: 10, gfaPerBlock: 660, costPerSqm: 100000, first: "Wisdom" },
] as const;

/** Sales products the register needs that the estate didn't have yet (priced on request, hidden from the website until Markjob sets them up) */
export const EXTRA_PRODUCTS = [
  { slug: "penthouse", name: "5-bed penthouse", kind: "APARTMENT" as const, bedrooms: 5, sortOrder: 4 },
  { slug: "town-house", name: "4-bed town house", kind: "HOUSE" as const, bedrooms: 4, sortOrder: 5 },
  { slug: "semi-detached-duplex", name: "3-bed semi-detached duplex", kind: "HOUSE" as const, bedrooms: 3, sortOrder: 6 },
];

/** 112 virtue names, one per block */
export const VIRTUES = `Harmony Faith Glory Hope Peace Mercy Wisdom Unity Grace Joy Patience Kindness Goodness Charity Honour Courage Valour Integrity
Loyalty Justice Truth Humility Liberty Serenity Prudence Temperance Diligence Honesty Gentleness Compassion Generosity Gratitude Purity Fortitude
Dignity Favour Blessing Bounty Felicity Concord Amity Fidelity Constance Tranquility Victory Triumph Destiny Promise Trust Devotion Zeal Splendour
Radiance Providence Covenant Excellence Prosperity Abundance Heritage Legacy Virtue Love Bliss Comfort Delight Harvest Haven Jubilee Kinship Light
Majesty Meekness Modesty Nobility Optimism Piety Plenty Praise Reverence Resilience Respect Sincerity Solace Strength Tenacity Vigilance Vision
Warmth Wonder Worth Assurance Beauty Benevolence Candour Clarity Confidence Consolation Discipline Endurance Equity Fellowship Friendship
Hospitality Industry Merit Mirth Perseverance Purpose Restoration Righteousness Simplicity Sympathy Thrift Tolerance`.split(/\s+/);

/** Assigns names: each type's example name first, then the next unused virtues in order. */
export function blockNames() {
  if (new Set(VIRTUES).size !== VIRTUES.length) throw new Error("Duplicate virtue name");
  const firsts: string[] = HEIRS_ASSET_TYPES.map((t) => t.first);
  const pool = VIRTUES.filter((v) => !firsts.includes(v));
  const out: Record<string, string[]> = {};
  for (const t of HEIRS_ASSET_TYPES) {
    out[t.code] = [t.first, ...pool.splice(0, t.blocks - 1)];
    if (out[t.code].length !== t.blocks) throw new Error("Not enough virtue names");
  }
  return out;
}
