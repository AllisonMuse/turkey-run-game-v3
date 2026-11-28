// Gobble Run 3D — v3 tuning and stage definitions.
// One place for every number the designers argue about: speeds, lanes,
// stamina, the farmer's temper, the weather, and what each stage throws
// at Pip. v3 adds weather that changes play, a Fury meter, combos, the
// dog-and-farmer pincer, net throws in the final chase, and three new
// shop upgrades on top of v2's five.

const GobbleConfig = {
  // The run is three stages of 400 metres, then the road never ends.
  stageLength: 400,
  laneX: [-2.4, 0, 2.4],
  lanes: 3,

  // Pip's movement. Speeds are metres per second of track.
  baseSpeed: 9,
  sprintMultiplier: 1.45,
  laneSwitchSpeed: 14,
  jumpVelocity: 8.2,
  flapVelocity: 6.4,
  gravity: 22,
  duckHeight: 0.55,

  // Stamina: sprint drains it, easy running fills it back.
  staminaMax: 100,
  staminaDrain: 34,
  staminaRegen: 16,

  // Fury: gobbles, near misses and corn chains fill it. Full means
  // Turkey Fury: 4 seconds invulnerable and 40% faster.
  furyMax: 100,
  furyGobble: 18,
  furyNearMiss: 12,
  furyCornChain: 4,
  furyDuration: 4,
  furySpeed: 1.4,
  furyPushback: 8,

  // Combo: corn picked up within the chain window multiplies corn score.
  comboWindow: 2.5,
  comboMax: 5,

  // Hearts and hits. A stumble lets the farmer gain; two quick stumbles
  // in a row cost a heart. A shield eats one hit whole.
  hearts: 3,
  stumbleWindow: 1.6,
  stumbleGain: 7,
  cleanPushback: 0.9,
  cornPushback: 0.35,

  // The farmer starts 16 metres behind Pip. At 0.8 he has him.
  farmerStartGap: 16,
  farmerCatchGap: 0.8,
  farmerBaseGain: 0.55,
  farmerSprintGain: 1.4,

  // The dinner bell: reach the gate before it rings for a time bonus.
  // When it rings, the farmer hunts harder for the rest of the stage.
  bellSeconds: 90,
  bellBonus: 500,
  bellRageGain: 0.5,

  // Scoring.
  scorePerMetre: 1,
  cornScore: 10,
  featherScore: 150,
  nearMissScore: 25,

  // The pincer: when the farmer is close the dog herds Pip, cutting off
  // the open lane. The net: in the final chase the farmer throws it.
  pincerGap: 10,
  netThrowEvery: 6,
  netTelegraph: 0.8,
  netStay: 3,

  // Weather: each stage has its own sky and its own way of fighting Pip.
  // gusts (stage 1) push him sideways; slick (stage 2) slows steering;
  // heat (stage 3) drains stamina near an oven.
  gustEvery: 12,
  gustTelegraph: 1.5,
  gustPush: 2.2,
  slickSteer: 0.85,
  heatDrain: 8,
  heatRange: 3,

  // The shop's eight upgrades, each with three levels.
  shop: [
    { id: 'boots', name: 'Sturdy Boots', desc: '+10% steering speed per level', cost: [30, 60, 100] },
    { id: 'cushion', name: 'Feather Cushion', desc: 'Land softer: +1s stumble window per level', cost: [25, 50, 90] },
    { id: 'magnet', name: 'Corn Magnet', desc: 'Pulls corn in from one lane further per level', cost: [35, 70, 110] },
    { id: 'wax', name: 'Wing Wax', desc: '+1 flap charge per level', cost: [40, 80, 120] },
    { id: 'repellent', name: 'Farmer Repellent', desc: 'Farmer starts 2m further back per level', cost: [45, 85, 130] },
    { id: 'wattle', name: 'Iron Wattle', desc: 'Stumbles cost 2m less farmer ground per level', cost: [35, 70, 110] },
    { id: 'storm', name: 'Storm Feathers', desc: 'Weather bites half as hard per level', cost: [40, 80, 120] },
    { id: 'shoe', name: 'Lucky Horseshoe', desc: 'Lv1 +1 heart · Lv2 +1 heart · Lv3 a shield each stage', cost: [50, 100, 160] },
  ],

  // Sixteen feats to earn, from first flight to freedom.
  feats: [
    { id: 'first-flight', name: 'First Flight', desc: 'Flap your wings for the first time' },
    { id: 'corn-50', name: 'Corn Hoarder', desc: 'Collect 50 corn in one run' },
    { id: 'feather-1', name: 'Golden Touch', desc: 'Collect a golden feather' },
    { id: 'feather-9', name: 'Legendary Bird', desc: 'Collect all 9 golden feathers' },
    { id: 'hide-1', name: 'Now You See Me', desc: 'Hide from the farmer in the bushes' },
    { id: 'sprint-1', name: 'Greased Lightning', desc: 'Sprint for 5 seconds straight' },
    { id: 'stage-1', name: 'Out of the Yard', desc: 'Clear the farmyard' },
    { id: 'stage-2', name: 'Cornfield Ghost', desc: 'Clear the cornfield' },
    { id: 'stage-3', name: 'Kitchen Survivor', desc: 'Clear the kitchen yard' },
    { id: 'near-miss-5', name: 'By a Feather', desc: '5 near misses in one run' },
    { id: 'no-hit', name: 'Untouchable', desc: 'Clear a stage without a single hit' },
    { id: 'freedom', name: 'Freedom', desc: 'Escape the farm and keep running' },
    { id: 'fury-1', name: 'Turkey Fury', desc: 'Unleash Turkey Fury for the first time' },
    { id: 'pincer-1', name: 'Pincer Breaker', desc: 'Slip out of a dog-and-farmer pincer' },
    { id: 'storm-1', name: 'Storm Runner', desc: 'Clear the cornfield in the drizzle without a hit' },
    { id: 'endless-2000', name: 'Dawn Runner', desc: 'Run 2,000 metres down the endless road' },
  ],

  // Each stage: palette, fog, hazards, weather and its own story beat.
  // The night runs dusk -> midnight -> dawn: the gate at the end of
  // stage three opens on the first light of Thanksgiving morning.
  stages: [
    {
      name: 'The Farmyard',
      sub: 'Dusk. The barn door is open and the farmer is coming. Watch for gusts.',
      weather: 'Dusk Breeze',
      weatherDesc: 'Gusts push Pip sideways — counter-steer when the leaves fly.',
      sky: 0x2b1e4a, fog: 0x2b1e4a, ground: 0x4a3b2a, grass: 0x3d5a2e,
      moon: 0xffe9b0, ambient: 0x8a7bb8,
      hazards: ['fence', 'hay', 'pumpkin'],
      hazardGap: [14, 22],
      cornLines: 7, feathers: 3, bushes: 3,
    },
    {
      name: 'The Cornfield',
      sub: 'Midnight drizzle between the stalks. The dog is out tonight.',
      weather: 'Midnight Drizzle',
      weatherDesc: 'Rain slicks the track — steering is slower. Fireflies mark the bushes.',
      sky: 0x0f1f3d, fog: 0x0f1f3d, ground: 0x2e2418, grass: 0x274d22,
      moon: 0xdfe9ff, ambient: 0x5a6a9a,
      hazards: ['stalk', 'scarecrow', 'branch'],
      hazardGap: [12, 19],
      cornLines: 8, feathers: 3, bushes: 5,
    },
    {
      name: 'The Kitchen Yard',
      sub: 'The oven glows. The knives are out. Dawn is coming — reach the gate.',
      weather: 'Ember Dawn',
      weatherDesc: 'Oven heat drains stamina up close. In the final chase the farmer throws his net.',
      sky: 0x3d1a12, fog: 0x3d1a12, ground: 0x3a2a22, grass: 0x4d3d22,
      moon: 0xffc98a, ambient: 0x9a6a5a,
      hazards: ['knife', 'oven', 'cart'],
      hazardGap: [11, 17],
      cornLines: 6, feathers: 3, bushes: 2,
    },
  ],
};

window.GobbleConfig = GobbleConfig;
