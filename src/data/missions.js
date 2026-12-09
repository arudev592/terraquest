export const LEVELS = [
  { level: 1, xpRequired: 0, rank: 'Novice Wanderer', perk: 'Starter trails & local field tasks unlocked' },
  { level: 2, xpRequired: 200, rank: 'Trail Scout', perk: 'Unlocks 12 km Solo Countryside & Aberdeen Waterfall' },
  { level: 3, xpRequired: 650, rank: 'Pathfinder', perk: 'Unlocks Dark Sky & Trail Steward challenges' },
  { level: 4, xpRequired: 1200, rank: 'Ridge Runner', perk: 'Unlocks 20 km Expedition & Cold Cascade' },
  { level: 5, xpRequired: 2000, rank: 'Warden of the Wild', perk: 'Unlocks 24-Hour Wild Camp & Analog Night' },
  { level: 6, xpRequired: 2900, rank: 'Summit Seeker', perk: 'Master explorer status & custom challenge aura' },
  { level: 7, xpRequired: 4000, rank: 'Mythic Explorer', perk: 'Legendary rank — forge & lead group expeditions' }
];

export function getLevelForXp(xp) {
  let current = LEVELS[0];
  for (const tier of LEVELS) {
    if (xp >= tier.xpRequired) {
      current = tier;
    }
  }
  const next = LEVELS.find((t) => t.level === current.level + 1) || null;
  return { current, next };
}

export const BUILTIN_MISSIONS = [
  {
    id: 'lvl1-sunrise-walk',
    title: 'First Light Reconnaissance',
    location: 'Neighborhood or Local Trail',
    category: 'endurance',
    categoryLabel: 'Endurance',
    levelRequired: 1,
    xp: 120,
    targetKm: 3,
    badge: { icon: '🌅', name: 'Dawn Walker' },
    illustration: 'default',
    blueprintCaption: 'Step out early or at golden hour and cover 3.0 km on foot.',
    description:
      'Begin your real-life adventure by walking 3 km outdoors without rushing. Notice three landmarks you usually overlook.',
    safetyTip: 'Wear comfortable shoes and carry a small bottle of water.',
    steps: [
      'Step outside and start your mission timer',
      'Walk at least 3.0 km along any outdoor route',
      'Photograph one interesting landmark or light shadow',
      'Log a brief reflection on what you noticed'
    ]
  },
  {
    id: 'lvl1-botanical-scout',
    title: 'Field Naturalist: 5 Wild Specimens',
    location: 'Park, Woods, or Roadside',
    category: 'explore',
    categoryLabel: 'Explore',
    levelRequired: 1,
    xp: 100,
    targetKm: 0,
    badge: { icon: '🌿', name: 'Field Botanist' },
    illustration: 'default',
    blueprintCaption: 'Observe closely — leave roots intact and photograph in place.',
    description:
      'Scout five distinct wild plants, leaves, bark textures, or wildflowers in your area. Document your favorite find.',
    safetyTip: 'Look without picking; avoid unknown berries or irritating plants.',
    steps: [
      'Spot 5 different plant, leaf, or moss species',
      'Observe the texture and habitat of each',
      'Capture a close-up photo of your best specimen'
    ]
  },
  {
    id: 'lvl1-quiet-bench',
    title: 'Unplugged Stillness (30 Min)',
    location: 'Quiet Outdoor Spot',
    category: 'craft',
    categoryLabel: 'Field Craft',
    levelRequired: 1,
    xp: 90,
    targetKm: 0,
    badge: { icon: '🦉', name: 'Silent Listener' },
    illustration: 'default',
    blueprintCaption: 'Leave your screen in your pocket for 30 minutes and tune into your surroundings.',
    description:
      'Find a tree, park bench, or quiet overlook. Sit completely unplugged for 30 minutes and note five distant sounds.',
    safetyTip: 'Pick a comfortable, safe daytime spot.',
    steps: [
      'Put your phone in your pocket and start the timer',
      'Wait 30 minutes without checking feeds or messages',
      'Write down 3–5 natural or ambient sounds you heard'
    ]
  },
  {
    id: 'lvl2-countryside-12km',
    title: 'Solo Countryside Hike — 12 km',
    location: 'Countryside Road',
    category: 'endurance',
    categoryLabel: 'Endurance',
    levelRequired: 2,
    xp: 300,
    targetKm: 12,
    badge: { icon: '🥾', name: 'Lone Road Strider' },
    illustration: 'countryside',
    blueprintCaption: '6 km out, 6 km back (or a 12 km loop) on a quiet rural road.',
    description:
      'Hike 12 km alone along a countryside road. Build steady mental endurance, pace yourself, and document the turnaround point.',
    safetyTip: 'Tell a friend your route, face oncoming traffic on roads without sidewalks, and pack 1.5L water + snacks.',
    steps: [
      'Pack water, snacks, and fully charged phone (offline ready)',
      'Reach the 6 km midpoint and take a rest',
      'Complete the full 12.0 km solo distance',
      'Capture a road photo and record your field log'
    ]
  },
  {
    id: 'lvl2-aberdeen-cairn',
    title: 'Aberdeen Waterfall Stone Monument',
    location: 'Aberdeen Waterfall',
    category: 'craft',
    categoryLabel: 'Field Craft',
    levelRequired: 2,
    xp: 280,
    targetKm: 2,
    badge: { icon: '🪨', name: 'Cairn Architect' },
    illustration: 'cairn',
    blueprintCaption: 'Build a balanced 5-tier stone monument on flat shoreline rock beside the falls (see blueprint).',
    description:
      'Journey to Aberdeen Waterfall. Select 5 river stones from wide flat base to small capstone and balance a stable stone monument beside the cascade.',
    safetyTip: 'Watch for wet, slippery rocks near the waterfall pool. Never disturb wildlife habitats; dismantle fragile tall stacks in busy parks if needed after photographing.',
    steps: [
      'Arrive safely at Aberdeen Waterfall shoreline',
      'Gather 5 graduated flat-ish stones (largest base to smallest top)',
      'Balance all 5 stones so the monument stands hands-free',
      'Snap a photo with the waterfall in the background'
    ]
  },
  {
    id: 'lvl3-starlight-watch',
    title: 'Dark Sky Constellation Hunt',
    location: 'Open Field / Outskirts',
    category: 'explore',
    categoryLabel: 'Explore',
    levelRequired: 3,
    xp: 320,
    targetKm: 0,
    badge: { icon: '🌌', name: 'Star Navigator' },
    illustration: 'stars',
    blueprintCaption: 'Allow 15 minutes in darkness for night vision to sharpen.',
    description:
      'Travel away from bright city lights after sunset. Let your eyes adapt for 15 minutes and locate at least 3 constellations with the naked eye.',
    safetyTip: 'Bring a warm layer, a headlamp (red-light mode if available), and share your location.',
    steps: [
      'Reach a low-light sky viewing spot after dusk',
      'Rest eyes away from bright screens for 15 minutes',
      'Identify 3 constellations or bright planets',
      'Log the names and sky conditions in your journal'
    ]
  },
  {
    id: 'lvl3-trail-steward',
    title: 'Guardian of the Trail',
    location: 'Any Trail, Riverbank, or Beach',
    category: 'craft',
    categoryLabel: 'Field Craft',
    levelRequired: 3,
    xp: 260,
    targetKm: 2,
    badge: { icon: '🌲', name: 'Earth Steward' },
    illustration: 'default',
    blueprintCaption: 'Leave the wild cleaner than you found it.',
    description:
      'Carry gloves and a reusable sack on a local walk and collect at least 15 pieces of stray litter along the trail or water edge.',
    safetyTip: 'Use sturdy gloves; do not pick up sharp glass or hazardous waste bare-handed.',
    steps: [
      'Bring gloves and a collection bag',
      'Walk a trail or shoreline and collect 15+ litter items',
      'Dispose/recycle properly and photograph the filled bag'
    ]
  },
  {
    id: 'lvl4-ridge-20km',
    title: 'Dawn-to-Dusk 20 km Expedition',
    location: 'Regional Trail / Ridge',
    category: 'endurance',
    categoryLabel: 'Endurance',
    levelRequired: 4,
    xp: 500,
    targetKm: 20,
    badge: { icon: '⛰️', name: 'Ridge Conqueror' },
    illustration: 'countryside',
    blueprintCaption: 'Long-range self-supported 20 km trek.',
    description:
      'Plan and complete a full 20 km day expedition across hills, rural tracks, or coastal paths with proper provisions.',
    safetyTip: 'Check weather forecast, carry first-aid essentials, 2L+ water, and emergency layers.',
    steps: [
      'Plan route and notify an emergency contact',
      'Reach 10 km halfway checkpoint and refuel',
      'Complete the 20.0 km trek before nightfall',
      'Upload summit or finish photo proof'
    ]
  },
  {
    id: 'lvl4-cold-cascade',
    title: 'Waterfall Mist & Cold Immersion',
    location: 'Mountain Stream or Waterfall Pool',
    category: 'endurance',
    categoryLabel: 'Endurance',
    levelRequired: 4,
    xp: 400,
    targetKm: 0,
    badge: { icon: '❄️', name: 'Frostbound' },
    illustration: 'cairn',
    blueprintCaption: 'Controlled breathing in cold natural water for 90 seconds.',
    description:
      'Step into a safe, shallow cold stream or waterfall pool for 90 seconds while maintaining calm, slow nasal breathing.',
    safetyTip: 'Never dive or enter fast currents. Bring a buddy if possible and dry warm clothes for immediately afterward.',
    steps: [
      'Verify safe entry, calm water, and warm towel ready',
      'Enter steadily and control your breath for 90 seconds',
      'Warm up thoroughly and log your experience'
    ]
  },
  {
    id: 'lvl5-bivouac-detox',
    title: '24-Hour Wild Camp & Analog Night',
    location: 'Designated Campsite or Cabin',
    category: 'explore',
    categoryLabel: 'Explore',
    levelRequired: 5,
    xp: 650,
    targetKm: 5,
    badge: { icon: '🔥', name: 'Hearthkeeper' },
    illustration: 'stars',
    blueprintCaption: 'One full day and night unplugged under the open sky.',
    description:
      'Spend 24 hours camping or staying off-grid without recreational screens. Cook a warm meal, watch dusk settle, and write a morning field report.',
    safetyTip: 'Follow local fire rules, check temperatures, and pack proper shelter.',
    steps: [
      'Set up camp before sunset',
      'Prepare an outdoor meal and enjoy an analog evening',
      'Wake with sunrise and log your final expedition entry'
    ]
  }
];
