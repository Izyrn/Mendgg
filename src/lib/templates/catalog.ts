import type { Project } from "../types";
import { ARCHETYPES, ArchName } from "./archetypes";
import { makeProject } from "./kit";

export const CATEGORIES = [
  "Minecraft", "Roblox", "Creator", "Social", "Text & Logos", "Product & SaaS", "Documentary", "Transitions", "FX",
] as const;
export type Category = (typeof CATEGORIES)[number];

export interface TemplateMeta {
  id: string;
  name: string;
  category: Category;
  arch: ArchName;
  accent: string;
  sprite: string;
  sub: string;
  dur: number;
  premium: boolean;
  /** variation index passed to the archetype (layout / easing / font) */
  variant: number;
}

const G = "#3ddc6a", C = "#2fd0ff", P = "#a24cff", O = "#ff9f1c", R = "#ff4d5e", Y = "#ffd23f", M = "#ff4fd8", B = "#4d7cff";

// [name, category, archetype, accent, sprite|"skin", subtitle, duration]
type Row = [string, Category, ArchName, string, string, string, number?];

const ROWS: Row[] = [
  // ── Minecraft ──
  ["Item Showcase", "Minecraft", "showcase", C, "diamond", "Rare drop · Legendary tier"],
  ["Premium Item Showcase", "Minecraft", "showcase", Y, "crown", "Exclusive · Limited edition"],
  ["Premium Item Showcase V2", "Minecraft", "showcase", M, "emerald", "Collector's series"],
  ["Item Popup", "Minecraft", "popup", G, "emerald", "Added to inventory"],
  ["New Item Panel", "Minecraft", "popup", C, "diamond", "You found a new item!"],
  ["Item Spinning", "Minecraft", "showcase", Y, "coin", "Spinning loot"],
  ["Item Select & Detail", "Minecraft", "card", C, "sword", "Select an item to inspect"],
  ["Item Detail Card", "Minecraft", "card", G, "pickaxe", "Mining · Tier III"],
  ["Item Ability Detail", "Minecraft", "card", P, "potion", "Passive · Active · Ultimate"],
  ["Item Ability Showcase", "Minecraft", "card", O, "star", "Unleash its power"],
  ["Weapon Showcase", "Minecraft", "showcase", R, "sword", "Forged in fire"],
  ["Legendary Weapon Card", "Minecraft", "card", Y, "sword", "Legendary · Soulbound"],
  ["RPG Weapon Showcase", "Minecraft", "showcase", B, "sword", "Damage 120 · Crit 18%"],
  ["Weapon Ability Card", "Minecraft", "card", R, "sword", "Cleave · Whirlwind · Execute"],
  ["Weapon Info & Abilities", "Minecraft", "card", O, "pickaxe", "Stats and abilities"],
  ["Armour Showcase", "Minecraft", "showcase", B, "shield", "Full set bonus unlocked"],
  ["Enchanting Animation", "Minecraft", "showcase", P, "potion", "Enchanted · Sharpness V"],
  ["Nether Portal Build", "Minecraft", "portal", P, "block", "Nether portal"],
  ["Quest Panel", "Minecraft", "card", O, "star", "Quest · Slay the Warden"],
  ["Quest Panel Player", "Minecraft", "card", G, "skin", "Quest accepted"],
  ["Boss Information Card", "Minecraft", "card", R, "skin", "Boss · Level 99"],
  ["Boss Info Polaroids", "Minecraft", "thumb", R, "skin", "Boss lineup"],
  ["Character Introduction", "Minecraft", "showcase", C, "skin", "Meet the hero"],
  ["Character Stat Card", "Minecraft", "card", G, "skin", "Level 42 · Adventurer"],
  ["Character Showcase", "Minecraft", "showcase", M, "skin", "Choose your fighter"],
  ["Gaming Character Card Overlay", "Minecraft", "card", B, "skin", "Player profile"],
  ["Player POV Tag", "Minecraft", "popup", C, "skin", "POV · Player One"],
  ["Minecraft Logo Reveal", "Minecraft", "logo", G, "block", "Block by block", 5],
  ["Bouncy 3D Minecraft Title", "Minecraft", "title", G, "block", "Episode 1", 5],
  ["Minecraft 3D Title", "Minecraft", "title", C, "diamond", "Survival Series", 5],
  ["Items Falling", "Minecraft", "falling", Y, "diamond", "Loot rain", 5],
  ["Minecraft Item Popups", "Minecraft", "popup", O, "pickaxe", "Achievement get!"],
  // ── Roblox ──
  ["Roblox Joining Game Card", "Roblox", "popup", R, "skin", "Joining game…"],
  ["Roblox Inventory Panel", "Roblox", "card", B, "shield", "Inventory · 24 items"],
  ["Roblox Character Showcase", "Roblox", "showcase", R, "skin", "Avatar reveal"],
  ["Roblox UI Popup", "Roblox", "popup", M, "heart", "+500 Robux"],
  ["Roblox Game Title", "Roblox", "title", R, "block", "New update!", 5],
  // ── Creator ──
  ["Subscriber Milestone", "Creator", "milestone", R, "star", "Thank you for 100K subscribers!", 7],
  ["Follower Milestone", "Creator", "milestone", M, "heart", "Followers and counting", 7],
  ["Subscriber Milestone Road", "Creator", "milestone", Y, "coin", "The road to 1M", 7],
  ["Milestone Reveal", "Creator", "milestone", C, "crown", "New milestone unlocked", 7],
  ["Neon Gem Progress Bar", "Creator", "milestone", G, "emerald", "Progress to goal", 7],
  ["Comment Callout", "Creator", "social", C, "skin", "This video is insane, keep going!"],
  ["Comment Showcase", "Creator", "social", M, "skin", "Best comment of the week"],
  ["Author Badge", "Creator", "popup", Y, "crown", "Verified creator"],
  ["Subscriber Animation", "Creator", "popup", R, "heart", "Subscribe"],
  ["Follower Reaction", "Creator", "falling", M, "heart", "Reactions", 5],
  ["Social Reactions", "Creator", "falling", B, "star", "Reactions", 5],
  ["Country Flag Pin", "Creator", "popup", G, "star", "Streaming from"],
  ["Hanging Rule Cards", "Creator", "card", O, "shield", "Server rules"],
  ["YouTube Thumbnail Showcase", "Creator", "thumb", R, "diamond", "Top thumbnails", 6],
  ["3D Thumbnail Flow", "Creator", "thumb", C, "skin", "Thumbnail flow", 6],
  ["Thumbnail Showcase", "Creator", "thumb", M, "sword", "Thumbnail showcase", 6],
  ["Thumbnail Item Reveals", "Creator", "thumb", Y, "emerald", "Item reveals", 6],
  ["Thumbnail Scene Intros", "Creator", "thumb", B, "star", "Scene intros", 6],
  // ── Social ──
  ["Tweet Reveal", "Social", "social", C, "skin", "Just shipped something big. Stay tuned."],
  ["Post Reveal", "Social", "social", M, "skin", "New post just dropped!"],
  ["Social Post Card", "Social", "social", B, "skin", "Hot take incoming…"],
  ["TikTok Caption Card", "Social", "social", M, "skin", "wait for it… 👀", 4],
  ["TikTok-style Captions", "Social", "title", M, "star", "WAIT FOR IT", 4],
  ["Reel Overlay", "Social", "popup", O, "heart", "Swipe up"],
  ["Social Popup", "Social", "popup", C, "star", "New follower!"],
  // ── Text & Logos ──
  ["Chrome Fantasy Title", "Text & Logos", "title", "#9fd8ff", "crown", "A fantasy awaits", 5],
  ["Fantasy Title", "Text & Logos", "title", P, "crown", "Legends begin here", 5],
  ["Round Title Glitch", "Text & Logos", "glitch", C, "star", "SYSTEM ONLINE", 5],
  ["Glitch Title", "Text & Logos", "glitch", M, "star", "SIGNAL LOST", 5],
  ["Embossed Logo Reveal", "Text & Logos", "logo", "#c9d1d9", "crown", "Embossed brand", 5],
  ["Logo Intro", "Text & Logos", "logo", B, "star", "Your brand here", 5],
  ["Logo Reveal", "Text & Logos", "logo", O, "diamond", "Creative studio", 5],
  ["3D Title Animation", "Text & Logos", "title", O, "diamond", "Coming soon", 5],
  ["Documentary Title", "Text & Logos", "title", "#e6d3a3", "star", "A true story", 5],
  ["Scene Intro", "Text & Logos", "title", C, "star", "Chapter One", 4],
  // ── Product & SaaS ──
  ["Search Bar Animation", "Product & SaaS", "search", B, "star", "best minecraft seeds 2026", 7],
  ["Typewriter Search Queries", "Product & SaaS", "search", C, "star", "how to build a nether portal", 7],
  ["Cursor Typing Animation", "Product & SaaS", "search", G, "star", "typing with a cursor…", 7],
  ["Product Feature Card", "Product & SaaS", "card", B, "diamond", "Feature highlights"],
  ["Feature Callouts", "Product & SaaS", "popup", C, "star", "Smart · Fast · Simple"],
  ["Tech Item Card", "Product & SaaS", "card", P, "diamond", "Next-gen hardware"],
  ["Product Showcase", "Product & SaaS", "showcase", B, "diamond", "Introducing the new standard"],
  ["Product Tag", "Product & SaaS", "popup", O, "coin", "$29 · Limited offer"],
  ["Pixel Button Swap", "Product & SaaS", "popup", G, "block", "Click to continue"],
  ["Custom List Grid", "Product & SaaS", "card", C, "emerald", "Top picks"],
  ["UI Reveal", "Product & SaaS", "search", M, "star", "Dashboard preview", 7],
  ["UI Motion Graphics", "Product & SaaS", "card", B, "star", "Interface in motion"],
  // ── Documentary ──
  ["Comparison Connections", "Documentary", "docu", C, "sword", "Two worlds, one story", 6],
  ["Comparison Graphic", "Documentary", "docu", O, "sword", "Head to head", 6],
  ["Connecting Lines", "Documentary", "docu", G, "sword", "Everything is connected", 6],
  ["Connection Lines", "Documentary", "docu", P, "star", "The link between", 6],
  ["Information Card", "Documentary", "card", "#e6d3a3", "star", "Key facts"],
  ["Storytelling Overlay", "Documentary", "card", B, "star", "Chapter overview"],
  ["Timeline Reveal", "Documentary", "docu", Y, "coin", "Through the years", 6],
  // ── Transitions ──
  ["Ball Wipe Transition", "Transitions", "wipe", P, "star", "Ball wipe", 3],
  ["Scene Wipe", "Transitions", "wipe", C, "star", "Scene wipe", 3],
  ["Blur Wipe", "Transitions", "wipe", M, "star", "Blur wipe", 3],
  ["Zoom Transition", "Transitions", "wipe", O, "star", "Zoom", 3],
  // ── FX ──
  ["Glass Shatter", "FX", "shatter", C, "star", "Shatter", 4],
  ["Glass Fracture", "FX", "shatter", B, "star", "Fracture", 4],
  ["Physics-driven Shards", "FX", "shatter", M, "star", "Shards", 4],
  ["Impact Effect", "FX", "shatter", O, "star", "Impact", 4],
  ["Particle Burst", "FX", "shatter", Y, "star", "Burst", 4],
];

const slug = (s: string) => s.toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "-").replace(/(^-|-$)/g, "");

export const TEMPLATES: TemplateMeta[] = ROWS.map(([name, category, arch, accent, sprite, sub, dur], i) => ({
  id: slug(name), name, category, arch, accent, sprite, sub, dur: dur ?? 5,
  premium: i % 4 === 1, variant: i % 3,
}));

export const getTemplate = (id: string) => TEMPLATES.find((t) => t.id === id);

export function buildTemplateScene(t: TemplateMeta) {
  return ARCHETYPES[t.arch]({ title: t.name, sub: t.sub, accent: t.accent, sprite: t.sprite, dur: t.dur }, t.variant);
}

/** Instantiate a template as a fresh, editable project. */
export function projectFromTemplate(t: TemplateMeta): Project {
  return makeProject(t.name, [buildTemplateScene(t)], t.id);
}
