# Tide & Tackle — dossier notes

A complete, original fishing game for make.fun's "Make the best fishing
game" bounty. Keyboard and mouse, static files under `game/`, no network,
all art and sound generated in code.

## The loop

Charge a cast (hold Space/mouse, power ping-pongs; distance buys rarity),
watch the bobber, hook inside the shrinking ring's gold zone for a
PERFECT HOOK, then fight: hold to reel while tension climbs, release
through telegraphed surges when the fish leaps, keep tension in the
green to drain stamina, land it before the line snaps. The catch pays
coins by species × weight × combo streak and lands in the catch log and
species journal.

## Depth inventory

- **24 species**, 5 rarity tiers (Common → LEGENDARY), each with weight
  range, coin value, fight rating, body shape and home spots: Sardine,
  Mackerel, Perch, Sea Bream, Rainbow Trout, Red Mullet, Grey Mullet,
  Bass, Pike, Coral Grouper, Bluefin Tuna, Golden Koi, Swordfish,
  Lantern Angler, Crimson Snapper, Mahi-Mahi, Giant Trevally, Opah,
  Silver Sturgeon, Ember Eel, Moonlit Marlin, Aurora Salmon,
  King of Tides, Glass Leviathan (up to 200 kg).
- **6 spots**: Sunny Pier, Coral Cove, Mistral Lake, Stormbreak Bay,
  Ember Reef, Abyssal Trench — own sky/water palettes, unlock prices
  0–7,000 coins, rarity multipliers ×1.0–×4.0, distinct species pools.
- **16 upgrades, 4 families**: 4 rods (cast power ×1–×2), 4 lines
  (strength ×1–×2.6), 4 lures (rare luck ×1–×3.2), 4 reels
  (reel speed ×1–×2.3), bought with catch coins in the tackle shop.
- **12 quests** with medals and rewards: catches, kilos, rare/epic/
  legendary counts, perfect hooks, combo streaks, journal completion.
- **Systems**: combo economy (+5%/catch), 06:00–20:00 day cycle with
  summaries, 5 weathers (Sunny/Breezy/Rainy/Golden Hour/Stormy) scaling
  bite rate and luck, catch log, journal counts + best weights,
  localStorage save, synthesized WebAudio SFX, particles, ambient fish.

## Screenshots (real renders, seeded demo state via ?shot=)

1. `1-hero-catch.jpg` — LEGENDARY King of Tides, 64.2 kg, +2,890 coins,
   combo ×8, catch log, Ember Reef at golden hour.
2. `2-tackle-shop.jpg` — all 16 upgrades, equipped/owned/buy states.
3. `3-journal-map.jpg` — 19/24 species recorded + the 6-spot travel map.
4. `4-quests-log.jpg` — 12 quest medals with progress + full catch log.

## Source layout

`game/src/data.js` catalogue · `game/src/art.js` code-drawn art ·
`game/src/audio.js` synthesized sound · `game/src/main.js` game logic ·
`main.ts` dossier hand-in · `vendor/makefun-game.ts` kit library unchanged.
