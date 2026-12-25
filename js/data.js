// REDLINE - prices, homes, cars, guns, tools, the black market and the radio.
// This is the easiest file to tweak. Change a number, save, reload.
'use strict';

const INTRO = [
  ['You’re out', 'Four years inside. You walk out with a pistol, a junk car, and a garage that smells like oil and rain.'],
  ['Tino', 'Your homeboy didn’t get out. The night before they opened your gate, they moved him to a place called Redline.'],
  ['Redline', 'It’s not on any map. Nobody will tell you where it is. Somebody in this city knows. Until then, start small, and work your way up.'],
];
const ENDING = [
  ['The inner city', 'You made it. Top floor, big windows, the whole thing. You can see the entire city from up here.'],
  ['The view', 'Every street, every roof. If there’s a prison under one of them, you’re looking right at it.'],
];

// Every home you buy opens more of the city, and the places there are worth more.
// opens = neighbourhoods it unlocks (names come from districtAt in map.js)
const HOMES = [ // nice: how nice that part of town is, from 0 (The Flats) to 5 (Downtown)
  { name: 'Crummy garage', price: 0, nice: 0, opens: ['The Flats'], text: 'It leaks. It’s yours.', hits: 'Trailers, corner shops, parking meters' },
  { name: 'Trailer in the Yards', price: 3500, nice: 1, opens: ['Northside Yards'], text: 'Two rooms and a door that locks.', hits: 'Warehouses, the docks, the black market' },
  { name: 'Southgate apartment', price: 18000, nice: 2, opens: ['Southgate'], text: 'Real walls. Loud neighbors.', hits: 'Houses, the motel, liquor stores, offices' },
  { name: 'Lower East rowhouse', price: 60000, nice: 3, opens: ['The Cut', 'Lower East', 'Sundown Beach'], text: 'Across the river. Things look different over here.', hits: 'Better houses, Zippy Mart, ATMs' },
  { name: 'Millbrook farmhouse', price: 130000, nice: 2, opens: ['Millbrook'], text: 'Corn, quiet, and a train that goes by every night.', hits: 'Farms, country stores, the railroad' },
  { name: 'Hill house', price: 230000, nice: 4, opens: ['Founders Hill', 'Eastbank'], text: 'A driveway, a view, and neighbors with alarms.', hits: 'The manor, the museum, the nightclub' },
  { name: 'Paper Row loft', price: 380000, nice: 2, opens: ['Paper Row'], text: 'An old print shop with a bed in it. It still smells like ink.', hits: 'Mills, warehouses, the print works' },
  { name: 'Suite on the Strip', price: 600000, nice: 5, opens: ['The Strip'], text: 'The lights never go off. You’ll need curtains.', hits: 'Hotels, big stores, the casino' },
  { name: 'Silver Canyon bungalow', price: 900000, nice: 3, opens: ['Silver Canyon'], text: 'A movie star used to live here. There’s a star on the door.', hits: 'Villas, the drive-in, the movie studio' },
  { name: 'Harbor Point houseboat', price: 1300000, nice: 4, opens: ['Harbor Point'], text: 'It rocks a little. You get used to it.', hits: 'Waterfront villas, the docks, the yachts' },
  { name: 'Civic Center flat', price: 1900000, nice: 4, opens: ['Civic Center'], text: 'Right across from the police. Nobody would ever look here.', hits: 'Offices, big stores, city hall' },
  { name: 'Skyport hangar', price: 2700000, nice: 3, opens: ['Skyport'], text: 'Room for a plane, or a lot of cars.', hits: 'Cargo warehouses, hotels, the airport' },
  { name: 'Inner city condo', price: 3800000, nice: 5, opens: ['Downtown'], text: 'Top floor, right in the middle of it all.', hits: 'Jewelers, big offices, the bank' },
  { name: 'Lighthouse', price: 6000000, nice: 4, opens: ['The Point'], text: 'The end of the road. From up there you can see the whole city.', hits: 'There’s only one thing left to do' },
];
// Every home starts a new chapter. say = what the narrator reads out
const CHAPTERS = [
  { t: 'Fresh out', say: 'Chapter one. Fresh out.' },
  { t: 'Dirty laundry', say: 'Chapter two. Dirty laundry.' },
  { t: 'All that glitters', say: 'Chapter three. All that glitters.' },
  { t: 'Across the river', say: 'Chapter four. Across the river.' },
  { t: 'The night train', say: 'Chapter five. The night train.' },
  { t: 'The good life', say: 'Chapter six. The good life.' },
  { t: 'Fresh ink', say: 'Chapter seven. Fresh ink.' },
  { t: 'House money', say: 'Chapter eight. House money.' },
  { t: 'Lights, camera', say: 'Chapter nine. Lights, camera.' },
  { t: 'Deep water', say: 'Chapter ten. Deep water.' },
  { t: 'Borrowed badges', say: 'Chapter eleven. Borrowed badges.' },
  { t: 'Final boarding', say: 'Chapter twelve. Final boarding.' },
  { t: 'The inner city', say: 'Chapter thirteen. The inner city.' },
  { t: 'Redline', say: 'Chapter fourteen. Redline.' },
];
const WORTH = [1, 2.2, 3.4, 6, 9, 13, 18, 25, 34, 45, 60, 78, 100, 120]; // how much richer loot gets with each home

// Cars. max = top speed (rolling drag takes a bit off it), acc = pickup, turn = steering, trunk = bags it holds, val = what the chop shop pays for a stolen one
const CARS = {
  junker: { name: 'Rust Bucket', L: 44, W: 20, acc: 85, max: 175, turn: 2.5, hp: 75, trunk: 3, val: 60, price: 0, text: 'It starts. Usually.' },
  hatch: { name: 'Pico', L: 38, W: 19, acc: 150, max: 210, turn: 3, hp: 90, trunk: 2, val: 220, price: 1200, text: 'Small and easy to park.' },
  sedan: { name: 'Calder', L: 44, W: 20, acc: 165, max: 240, turn: 2.8, hp: 110, trunk: 3, val: 320, price: 2600, text: 'Nobody looks at it twice.' },
  wagon: { name: 'Estate', L: 48, W: 20, acc: 135, max: 205, turn: 2.6, hp: 120, trunk: 5, val: 380, price: 3400, text: 'Long, dull, big trunk.' },
  pickup: { name: 'Mule', L: 48, W: 21, acc: 140, max: 212, turn: 2.6, hp: 160, trunk: 4, val: 400, price: 4200, text: 'Takes a beating.' },
  van: { name: 'Boxer van', L: 49, W: 23, acc: 110, max: 190, turn: 2.3, hp: 180, trunk: 6, val: 450, price: 5600, text: 'The most room for bags.' },
  muscle: { name: 'Brawler', L: 47, W: 21, acc: 310, max: 345, turn: 2.5, hp: 130, trunk: 2, val: 1100, price: 14000, text: 'Fast in a line. Slides in the rain.' },
  suv: { name: 'Ranger XL', L: 48, W: 23, acc: 190, max: 275, turn: 2.5, hp: 220, trunk: 5, val: 1300, price: 19000, text: 'Heavy, tough, roomy.' },
  coupe: { name: 'Vela', L: 43, W: 20, acc: 290, max: 360, turn: 3, hp: 105, trunk: 2, val: 1800, price: 27000, text: 'Quick and clean.' },
  sport: { name: 'Stiletto', L: 43, W: 20, acc: 370, max: 410, turn: 3.15, hp: 95, trunk: 1, val: 2800, price: 48000, text: 'Outruns most police.' },
  lux: { name: 'Regent', L: 50, W: 21, acc: 250, max: 335, turn: 2.7, hp: 155, trunk: 4, val: 3200, price: 62000, text: 'Smooth, solid, real trunk.' },
  super: { name: 'Comet GT', L: 45, W: 21, acc: 450, max: 500, turn: 3.3, hp: 100, trunk: 1, val: 7500, price: 180000, text: 'Gone before they turn their heads.' },
  hyper: { name: 'Redline R1', L: 46, W: 22, acc: 540, max: 580, turn: 3.45, hp: 110, trunk: 1, val: 15000, price: 420000, text: 'The one with your name on it.' },
  washvan: { name: 'Laundry van', L: 50, W: 23, acc: 150, max: 250, turn: 2.4, hp: 210, trunk: 8, val: 500, price: 0, text: 'Holds 8 bags. Nobody looks at it twice.' },
  tow: { name: 'Tow truck', L: 54, W: 23, acc: 175, max: 285, turn: 2.35, hp: 380, trunk: 6, val: 900, price: 0, text: 'Goes through steel.' },
  garbage: { name: 'Garbage truck', L: 62, W: 26, acc: 160, max: 285, turn: 2.05, hp: 560, trunk: 8, val: 700, price: 0, text: 'Eleven tons of bad smell.' },
  armor: { name: 'Money truck', L: 56, W: 25, acc: 150, max: 270, turn: 2.1, hp: 900, trunk: 8, val: 2000, price: 0, text: 'Slow, ugly, nearly impossible to stop.' },
  swat: { name: 'SWAT van', L: 54, W: 25, acc: 215, max: 325, turn: 2.35, hp: 600, trunk: 8, val: 0, price: 0, text: 'Everybody gets out of its way.' },
  gold1: { name: 'Gold Redline', L: 46, W: 22, acc: 570, max: 610, turn: 3.5, hp: 150, trunk: 2, val: 15000, price: 0, text: 'There’s only one.' },
  iron: { name: 'The Iron Horse', L: 52, W: 24, acc: 260, max: 330, turn: 2.6, hp: 700, trunk: 6, val: 4000, price: 0, text: 'Built out of train parts. It drives through almost anything.' },
  limo: { name: 'The High Roller', L: 66, W: 22, acc: 300, max: 400, turn: 2.4, hp: 520, trunk: 8, val: 9000, price: 0, text: 'Long, red, and very hard to hurt.' },
  stunt: { name: 'The stunt car', L: 46, W: 21, acc: 440, max: 470, turn: 3.4, hp: 600, trunk: 3, val: 8000, price: 0, text: 'Made to be crashed for a living.' },
  jet: { name: 'The Runway GT', L: 50, W: 22, acc: 660, max: 690, turn: 3.3, hp: 180, trunk: 2, val: 20000, price: 0, text: 'Somebody put part of a plane in a car.' },
  bus: { name: 'Prison bus', L: 84, W: 27, acc: 235, max: 318, turn: 2, hp: 1300, trunk: 6, val: 1500, price: 0, text: 'It hasn’t moved since before you went away.' },
  // the ones below came with the new lots. grip = holds the road better (or worse), mass = shoves other cars around, crush = what it does to them, bp = how much of a bullet gets through to you, quiet = electric
  pip: { name: 'Pip', L: 33, W: 17, acc: 125, max: 190, turn: 3.6, hp: 60, trunk: 1, val: 120, price: 650, text: 'Smaller than your couch. Turns like a shopping cart.' },
  taxi: { name: 'Checker', L: 46, W: 21, acc: 175, max: 252, turn: 2.9, hp: 145, trunk: 4, val: 420, price: 6800, text: 'An old taxi. The meter still runs.' },
  low: { name: 'Sunday 64', L: 51, W: 21, acc: 190, max: 268, turn: 2.4, hp: 150, trunk: 4, val: 800, price: 9800, text: 'Long, low, and in no hurry.' },
  camper: { name: 'Wayfarer', L: 57, W: 24, acc: 110, max: 200, turn: 2.15, hp: 240, trunk: 8, val: 700, price: 12500, text: 'There’s a bed in there. And room for 8 bags.' },
  drift: { name: 'Kaido', L: 42, W: 20, acc: 335, max: 335, turn: 3.35, hp: 95, trunk: 1, val: 1400, price: 16500, grip: .5, text: 'The back end never stops moving.' },
  buggy: { name: 'Dustdevil', L: 38, W: 23, acc: 390, max: 335, turn: 3.7, hp: 90, trunk: 1, val: 1700, price: 29000, grip: 1.3, text: 'A seat, an engine and some pipes.' },
  crew: { name: 'Mule HD', L: 55, W: 23, acc: 215, max: 290, turn: 2.45, hp: 340, trunk: 7, val: 2000, price: 34000, mass: 1.4, text: 'The Mule, all grown up.' },
  jeep: { name: 'Trailhead', L: 43, W: 23, acc: 255, max: 302, turn: 2.95, hp: 260, trunk: 4, val: 2100, price: 39000, grip: 1.35, text: 'Square, tough, holds on in the rain.' },
  mover: { name: 'Box truck', L: 62, W: 26, acc: 140, max: 238, turn: 2.1, hp: 420, trunk: 12, val: 1500, price: 46000, mass: 1.8, text: 'Room for 12 bags. Drives like a house.' },
  monster: { name: 'Big Betty', L: 56, W: 32, acc: 265, max: 305, turn: 2.55, hp: 900, trunk: 3, val: 6000, price: 125000, mass: 3, crush: 7, text: 'Other cars are just speed bumps.' },
  conv: { name: 'Riviera', L: 46, W: 21, acc: 305, max: 368, turn: 3.05, hp: 110, trunk: 2, val: 2900, price: 78000, text: 'Roof down, radio up.' },
  rs: { name: 'Calder RS', L: 45, W: 21, acc: 370, max: 398, turn: 3.15, hp: 170, trunk: 4, val: 3900, price: 112000, text: 'Looks like a family car. It isn’t one.' },
  gt: { name: 'Monarch GT', L: 49, W: 21, acc: 425, max: 472, turn: 3.15, hp: 190, trunk: 4, val: 5600, price: 260000, text: 'Very fast, with a real trunk.' },
  viper: { name: 'Vipera', L: 45, W: 22, acc: 515, max: 540, turn: 3.4, hp: 120, trunk: 1, val: 9000, price: 330000, text: 'All angles. It looks fast when it’s parked.' },
  rally: { name: 'Fjord R4', L: 42, W: 20, acc: 475, max: 455, turn: 3.6, hp: 210, trunk: 3, val: 6000, price: 380000, grip: 1.9, text: 'Rain? What rain?' },
  roadster: { name: 'Kestrel', L: 39, W: 19, acc: 505, max: 492, turn: 3.95, hp: 105, trunk: 1, val: 7000, price: 460000, grip: 1.35, text: 'Goes where you look.' },
  hush: { name: 'Hush', L: 47, W: 21, acc: 640, max: 465, turn: 3.25, hp: 180, trunk: 4, val: 8000, price: 540000, grip: 1.2, quiet: 1, text: 'Electric. Gone before anybody hears it.' },
  nomad: { name: 'Nomad 6x6', L: 61, W: 25, acc: 305, max: 362, turn: 2.6, hp: 850, trunk: 10, val: 9000, price: 620000, mass: 2, grip: 1.3, text: 'Six wheels, ten bags, no worries.' },
  pursuit: { name: 'The Unmarked', L: 46, W: 21, acc: 480, max: 505, turn: 3.25, hp: 420, trunk: 4, val: 9000, price: 780000, mass: 1.3, text: 'The airport police sold it by mistake.' },
  apc: { name: 'Bulwark', L: 53, W: 26, acc: 335, max: 378, turn: 2.7, hp: 1300, trunk: 8, val: 12000, price: 950000, mass: 2.4, bp: .3, text: 'Bullets just make it dirty.' },
  lm: { name: 'Longtail', L: 53, W: 23, acc: 595, max: 612, turn: 3.55, hp: 150, trunk: 1, val: 16000, price: 1200000, grip: 1.45, text: 'A race car with a license plate.' },
  king: { name: 'Sovereign', L: 57, W: 23, acc: 425, max: 462, turn: 2.95, hp: 650, trunk: 8, val: 16000, price: 1500000, bp: .55, mass: 1.5, text: 'Bulletproof, quiet, and the seats warm up.' },
  eclipse: { name: 'Eclipse', L: 47, W: 22, acc: 630, max: 642, turn: 3.6, hp: 150, trunk: 2, val: 20000, price: 1900000, grip: 1.25, text: 'You see the tail lights. Then you don’t.' },
  zero: { name: 'Zero', L: 46, W: 23, acc: 710, max: 672, turn: 3.85, hp: 200, trunk: 2, val: 25000, price: 2800000, grip: 1.55, text: 'They made three. This is the one that’s for sale.' },
  juno: { name: 'Nightjar', L: 45, W: 21, acc: 560, max: 560, turn: 3.75, hp: 190, trunk: 2, val: 14000, price: 0, grip: 1.25, text: 'Juno’s car. Ten years, no losses. One loss.' },
  police: { name: 'Police car', L: 45, W: 20, acc: 225, max: 262, turn: 2.9, hp: 130, trunk: 2, val: 0, price: 0 },
};
const topSpeed = k => 1 / (1 / k.max + .15 / k.acc); // what it really reaches on the road
/* Gun stores and car lots. hm = the home that opens that part of town, so the better your home, the better the store.
   stock = what's new there. Gun stores also sell everything the cheaper ones do. roof, floor and hf (how tall) are for the building */
const STORES = [
  { id: 'loud', k: 'guns', hm: 0, name: 'Loud & Clear', roof: '#5a5f45', wall: 'peg', stock: ['pocket', 'pistol', 'plink', 'revolver', 'sawed'], text: 'Cheap guns, no questions.' },
  { id: 'dock', k: 'guns', hm: 1, name: 'Dockside Surplus', roof: '#4d6248', wall: 'steel', stock: ['burst', 'nail', 'machine', 'double', 'flare', 'smg', 'shotgun'], text: 'It fell off a boat. Lots of boats.' },
  { id: 'sonny', k: 'guns', hm: 3, name: 'Sonny’s Sporting Goods', roof: '#8a4a2c', wall: 'panel', stock: ['duals', 'cannon', 'crossbow', 'pdw', 'carbine', 'lever', 'rifle'], text: 'Hunting season is all year here.' },
  { id: 'uptown', k: 'guns', hm: 5, name: 'Loud & Clear Uptown', roof: '#5a5f45', wall: 'peg', stock: ['autoshot', 'marksman', 'tommy', 'bull', 'lmg'], text: 'Same owner, better lighting.' },
  { id: 'foundry', k: 'guns', hm: 6, name: 'The Foundry', roof: '#54433f', wall: 'brick', stock: ['slug', 'bouncer', 'launcher', 'dragon'], text: 'They make their own. Some of it even works twice.' },
  { id: 'props', k: 'guns', hm: 8, name: 'The Prop House', roof: '#a8763a', wall: 'foam', stock: ['cowboy', 'raygun', 'mini'], text: 'Movie guns. The labels say fake. The labels are wrong.' },
  { id: 'shield', k: 'guns', hm: 10, name: 'Shield Supply', roof: '#3f4f63', wall: 'steel', stock: ['smart', 'riot', 'battle'], text: 'Where the police shop. You’re not the police, but they don’t check.' },
  { id: 'last', k: 'guns', hm: 13, name: 'Last Light Arms', roof: '#2c3440', wall: 'foam', stock: ['whisper', 'rocket', 'storm', 'rail'], text: 'The best guns in the city. For the last thing you’ll ever need them for.' },
  { id: 'used', k: 'cars', hm: 0, name: 'Used cars', look: 'used', stock: ['pip', 'hatch', 'sedan', 'wagon', 'pickup', 'van'], text: 'No refunds.' },
  { id: 'south', k: 'cars', hm: 2, name: 'Southgate Motors', look: 'used', roof: '#8a3a4a', stock: ['taxi', 'low', 'camper', 'muscle', 'drift', 'suv'], text: 'Every car has a story. Don’t ask.' },
  { id: 'bigsky', k: 'cars', hm: 4, name: 'Big Sky Trucks', look: 'used', roof: '#8a2f26', floor: 'SAND', stock: ['buggy', 'crew', 'jeep', 'mover', 'monster'], text: 'If it fits on a normal road, they don’t sell it.' },
  { id: 'apex', k: 'cars', hm: 5, name: 'Apex Motors', look: 'apex', roof: '#23272c', stock: ['coupe', 'sport', 'lux', 'conv', 'rs'], text: 'Please don’t touch the paint.' },
  { id: 'exotic', k: 'cars', hm: 7, name: 'Strip Exotics', look: 'apex', roof: '#7a2f6a', hf: .24, palms: 1, neon: 1, stock: ['super', 'gt', 'viper', 'hyper'], text: 'Win big, drive home in one.' },
  { id: 'pier', k: 'cars', hm: 9, name: 'Pier Imports', look: 'apex', roof: '#2f6a8a', floor: 'WOOD', palms: 1, stock: ['rally', 'roadster', 'hush', 'nomad'], text: 'Straight off the boat.' },
  { id: 'hangar', k: 'cars', hm: 11, name: 'Hangar 9 Motors', look: 'apex', roof: '#7d8a92', floor: 'CONC', hf: .2, stock: ['pursuit', 'apc', 'lm'], text: 'They test them on the runway.' },
  { id: 'meridian', k: 'cars', hm: 12, name: 'Meridian Motorcars', look: 'apex', roof: '#3d5566', hf: .42, stock: ['king', 'eclipse', 'zero'], text: 'By appointment. You’re the appointment.' },
];
const storeOf = id => STORES.find(s => s.id === id), storesOf = k => STORES.filter(s => s.k === k), storesAt = n => STORES.filter(s => s.hm === n);
const TRAFFIC = [ // what people drive in each part of town, poorest first
  ['junker', 'junker', 'junker', 'hatch', 'hatch', 'sedan', 'pickup', 'pip'],
  ['junker', 'hatch', 'sedan', 'pickup', 'pickup', 'van', 'van', 'pip', 'mover'],
  ['junker', 'hatch', 'sedan', 'sedan', 'wagon', 'pickup', 'van', 'muscle', 'low', 'camper', 'crew'],
  ['hatch', 'sedan', 'wagon', 'suv', 'muscle', 'coupe', 'van', 'sedan', 'taxi', 'taxi', 'drift', 'jeep'],
  ['sedan', 'suv', 'suv', 'lux', 'coupe', 'coupe', 'sport', 'wagon', 'taxi', 'conv', 'rs', 'jeep'],
  ['lux', 'suv', 'coupe', 'sport', 'sport', 'super', 'sedan', 'lux', 'taxi', 'taxi', 'conv', 'gt'],
];

// Guns. turn = how fast it swings toward your mouse, lower is heavier. hand = handgun. len = how long it looks.
const GUNS = [
  { id: 'fists', name: 'Fists', melee: 1, dmg: 26, rate: .42, turn: 7 },
  { id: 'pistol', name: 'Pistol', dmg: 24, rate: .2, mag: 12, spread: .03, turn: 4.4, reload: 1.1, kick: 2, car: 1, hand: 1, len: 6, price: 300, ammo: 24, ammoCost: 30 },
  { id: 'pocket', name: 'Pocket pistol', dmg: 17, rate: .16, mag: 8, spread: .045, turn: 5.4, reload: .8, kick: 1.4, car: 1, hand: 1, len: 5, snd: 'pistol', price: 180, ammo: 24, ammoCost: 20 },
  { id: 'revolver', name: 'Revolver', dmg: 58, rate: .55, mag: 6, spread: .015, turn: 3.7, reload: 1.7, kick: 6, car: 1, hand: 1, len: 7.5, price: 900, ammo: 18, ammoCost: 45 },
  { id: 'sawed', name: 'Sawed-off', dmg: 14, pellets: 9, rate: .45, mag: 2, spread: .3, turn: 3.6, reload: 1.3, kick: 8, car: 1, hand: 1, len: 9, snd: 'shotgun', wood: 1, price: 1400, ammo: 12, ammoCost: 50 },
  { id: 'burst', name: 'Burst pistol', dmg: 21, rate: .46, burst: 3, mag: 18, spread: .04, turn: 4.1, reload: 1.2, kick: 2, car: 1, hand: 1, len: 7.5, snd: 'pistol', price: 1800, ammo: 36, ammoCost: 50 },
  { id: 'machine', name: 'Machine pistol', dmg: 13, rate: .065, mag: 20, spread: .11, turn: 4, reload: 1.2, kick: 1.6, auto: 1, car: 1, hand: 1, len: 7, snd: 'smg', price: 2200, ammo: 60, ammoCost: 60 },
  { id: 'cannon', name: 'Hand cannon', dmg: 85, rate: .6, mag: 7, spread: .02, turn: 3.1, reload: 1.6, kick: 9, car: 1, hand: 1, len: 8.5, snd: 'revolver', price: 7500, ammo: 14, ammoCost: 90 },
  { id: 'double', name: 'Double barrel', dmg: 17, pellets: 10, rate: .3, mag: 2, spread: .2, turn: 2.9, reload: 1.6, kick: 10, len: 16, snd: 'shotgun', wood: 1, price: 2400, ammo: 12, ammoCost: 50 },
  { id: 'smg', name: 'SMG', dmg: 16, rate: .075, mag: 30, spread: .08, turn: 3.5, reload: 1.5, kick: 1.6, auto: 1, car: 1, len: 9, price: 3200, ammo: 60, ammoCost: 60 },
  { id: 'shotgun', name: 'Pump shotgun', dmg: 13, pellets: 7, rate: .8, mag: 6, spread: .17, turn: 2.6, reload: 1.9, kick: 7, len: 15, wood: 1, price: 4000, ammo: 12, ammoCost: 50 },
  { id: 'crossbow', name: 'Crossbow', dmg: 130, rate: .9, mag: 1, spread: .008, turn: 2.5, reload: 1.4, kick: 3, len: 13, snd: 'twang', quiet: 1, bow: 1, wood: 1, price: 5200, ammo: 8, ammoCost: 60 },
  { id: 'pdw', name: 'PDW', dmg: 17, rate: .055, mag: 50, spread: .07, turn: 3.6, reload: 1.7, kick: 1.3, auto: 1, car: 1, len: 8.5, snd: 'smg', price: 7800, ammo: 100, ammoCost: 90 },
  { id: 'carbine', name: 'Carbine', dmg: 42, rate: .19, mag: 20, spread: .02, turn: 2.5, reload: 1.6, kick: 3, far: 1.25, len: 15, snd: 'rifle', price: 8600, ammo: 40, ammoCost: 90 },
  { id: 'rifle', name: 'Rifle', dmg: 34, rate: .11, mag: 30, spread: .035, turn: 2, reload: 1.9, kick: 3, auto: 1, len: 16, price: 11000, ammo: 60, ammoCost: 120 },
  { id: 'autoshot', name: 'Auto shotgun', dmg: 12, pellets: 7, rate: .28, mag: 12, spread: .19, turn: 2.1, reload: 2.4, kick: 6, auto: 1, len: 15, snd: 'shotgun', price: 24000, ammo: 24, ammoCost: 110 },
  { id: 'marksman', name: 'Marksman rifle', dmg: 120, rate: .9, mag: 8, spread: .004, turn: 1.6, reload: 2.2, kick: 8, far: 1.7, len: 21, snd: 'revolver', wood: 1, price: 30000, ammo: 16, ammoCost: 160 },
  { id: 'lmg', name: 'Light machine gun', dmg: 30, rate: .085, mag: 100, spread: .07, turn: 1.2, reload: 3.4, kick: 3, auto: 1, len: 19, snd: 'rifle', price: 52000, ammo: 100, ammoCost: 260 },
  { id: 'launcher', name: 'Grenade launcher', dmg: 0, blast: 1, rate: 1, mag: 1, spread: .01, turn: 1.7, reload: 2, kick: 8, len: 13, snd: 'thump', price: 74000, ammo: 4, ammoCost: 900 },
  // the next two only come from gang bosses. The price here just sets what mods cost
  { id: 'fang', name: 'Fang’s revolver', dmg: 74, rate: .4, mag: 8, spread: .012, turn: 4, reload: 1.4, kick: 6, car: 1, hand: 1, len: 8.5, snd: 'revolver', price: 2600, ammo: 16, ammoCost: 50, prize: 1 },
  { id: 'harpoon', name: 'Harpoon gun', dmg: 175, rate: 1, mag: 1, spread: .004, turn: 2.4, reload: 1.4, kick: 4, far: 1.3, len: 19, snd: 'twang', quiet: 1, bow: 1, thru: 1, price: 9000, ammo: 6, ammoCost: 90, prize: 1 },
  { id: 'gold', name: 'Old Sterling’s pistol', dmg: 88, rate: .3, mag: 10, spread: .009, turn: 4.6, reload: 1.1, kick: 5, car: 1, hand: 1, len: 8, snd: 'revolver', price: 9000, ammo: 20, ammoCost: 90, prize: 1 },
  // New ones go at the end, because online games send a gun as its number in this list.
  // v = bullet speed, burn = seconds on fire, bn = bounces, sm = finds people by itself, wl = how much wall it goes through, spin = seconds to spin up, odd = no suppressor or special rounds, fx = how the shot looks
  { id: 'plink', name: 'Varmint rifle', dmg: 27, rate: .26, mag: 10, spread: .012, turn: 3.6, reload: 1.5, kick: 1.2, far: 1.15, len: 14, snd: 'pistol', wood: 1, price: 650, ammo: 30, ammoCost: 25 },
  { id: 'nail', name: 'Nail gun', dmg: 17, rate: .13, mag: 24, spread: .06, turn: 4.2, reload: 1.6, kick: .6, auto: 1, car: 1, hand: 1, len: 7, snd: 'pip', quiet: 1, far: .5, odd: 1, fx: 'nail', price: 1900, ammo: 48, ammoCost: 40 },
  { id: 'flare', name: 'Flare gun', dmg: 34, burn: 5, rate: .9, mag: 1, spread: .02, turn: 4.2, reload: 1.3, kick: 3, car: 1, hand: 1, len: 7, snd: 'whoosh', v: 520, far: 1.3, odd: 1, fx: 'flare', price: 2600, ammo: 10, ammoCost: 60 },
  { id: 'duals', name: 'Twin pistols', dmg: 24, rate: .13, mag: 28, spread: .055, turn: 3.9, reload: 1.9, kick: 2, auto: 1, car: 1, hand: 1, dual: 1, len: 6, snd: 'pistol', price: 6400, ammo: 56, ammoCost: 70 },
  { id: 'lever', name: 'Lever-action rifle', dmg: 64, rate: .42, mag: 9, spread: .012, turn: 2.7, reload: 2, kick: 5, far: 1.3, len: 17, snd: 'revolver', wood: 1, price: 9400, ammo: 27, ammoCost: 90 },
  { id: 'tommy', name: 'The Chopper', dmg: 24, rate: .07, mag: 75, spread: .085, turn: 2.5, reload: 2.4, kick: 2.4, auto: 1, len: 14, snd: 'smg', wood: 1, price: 36000, ammo: 150, ammoCost: 140 },
  { id: 'bull', name: 'Bullpup rifle', dmg: 39, rate: .095, mag: 36, spread: .028, turn: 3.1, reload: 1.7, kick: 2.4, auto: 1, far: 1.15, len: 12, snd: 'rifle', price: 44000, ammo: 72, ammoCost: 160 },
  { id: 'slug', name: 'Slug gun', dmg: 210, rate: .85, mag: 5, spread: .01, turn: 2.4, reload: 2.2, kick: 11, far: 1.1, ap: 1, len: 16, snd: 'shotgun', price: 58000, ammo: 15, ammoCost: 180 },
  { id: 'bouncer', name: 'The Bouncer', dmg: 46, rate: .16, mag: 24, spread: .03, turn: 3, reload: 1.7, kick: 2.2, auto: 1, bn: 3, far: 1.6, len: 12, snd: 'boing', odd: 1, fx: 'bounce', price: 66000, ammo: 48, ammoCost: 200 },
  { id: 'dragon', name: 'The Dragon', dmg: 6, pellets: 3, burn: 3, rate: .05, mag: 150, spread: .16, turn: 2, reload: 2.8, kick: .6, auto: 1, v: 430, far: .56, thru: 1, len: 15, snd: 'flame', odd: 1, fx: 'flame', price: 98000, ammo: 150, ammoCost: 300 },
  { id: 'cowboy', name: 'Twin revolvers', dmg: 78, rate: .22, mag: 12, spread: .022, turn: 3.7, reload: 2.2, kick: 6, auto: 1, car: 1, hand: 1, dual: 1, len: 7.5, snd: 'revolver', price: 130000, ammo: 36, ammoCost: 260 },
  { id: 'raygun', name: 'Ray gun', dmg: 66, rate: .22, mag: 20, spread: .004, turn: 4.3, reload: 1.5, kick: .8, car: 1, hand: 1, quiet: 1, thru: 1, v: 2000, far: .56, len: 7.5, snd: 'laser', odd: 1, fx: 'laser', price: 190000, ammo: 40, ammoCost: 300 },
  { id: 'mini', name: 'Minigun', dmg: 24, rate: .032, mag: 300, spread: .09, turn: 1, reload: 4.2, kick: 2, auto: 1, spin: .7, len: 20, snd: 'mini', odd: 1, price: 260000, ammo: 300, ammoCost: 700 },
  { id: 'riot', name: 'Riot gun', dmg: 9, stun: 3.5, rate: .5, mag: 8, spread: .03, turn: 3, reload: 2, kick: 5, len: 13, snd: 'thump', odd: 1, fx: 'bean', price: 150000, ammo: 24, ammoCost: 120 },
  { id: 'battle', name: 'Battle rifle', dmg: 64, rate: .13, mag: 30, spread: .016, turn: 2.3, reload: 1.9, kick: 3.6, auto: 1, far: 1.4, len: 18, snd: 'rifle', price: 340000, ammo: 60, ammoCost: 320 },
  { id: 'smart', name: 'Smart pistol', dmg: 44, rate: .15, mag: 18, spread: .05, turn: 5, reload: 1.2, kick: 1.5, car: 1, hand: 1, sm: 1, v: 620, far: 1.4, len: 8, snd: 'pistol', odd: 1, fx: 'smart', price: 420000, ammo: 54, ammoCost: 380 },
  { id: 'whisper', name: 'The Whisper', dmg: 260, rate: 1, mag: 6, spread: .001, turn: 2, reload: 2.2, kick: 5, far: 2.2, quiet: 1, thru: 1, len: 24, snd: 'pip', price: 700000, ammo: 18, ammoCost: 450 },
  { id: 'rocket', name: 'Rocket launcher', dmg: 0, blast: 1, big: 1.8, pow: 3, rate: 1.2, mag: 1, spread: .006, turn: 1.5, reload: 2.4, kick: 12, v: 640, far: 1.7, len: 20, snd: 'whoosh', odd: 1, fx: 'rocket', price: 950000, ammo: 6, ammoCost: 2400 },
  { id: 'storm', name: 'The Storm', dmg: 20, pellets: 9, rate: .17, mag: 32, spread: .15, turn: 2.2, reload: 2.6, kick: 6, auto: 1, len: 16, snd: 'shotgun', price: 1200000, ammo: 64, ammoCost: 900 },
  { id: 'rail', name: 'Railgun', dmg: 900, rate: 1.5, mag: 4, spread: 0, turn: 1.7, reload: 2.8, kick: 14, thru: 1, pc: 1, wl: 4, v: 2600, far: .95, len: 22, snd: 'rail', odd: 1, fx: 'rail', price: 1600000, ammo: 12, ammoCost: 1800 },
];
// Things you swing. reach = how far, r = how wide, stun = seconds they stay down, at = who sells it. Press 1 again to switch.
const MELEE = [
  { id: 'hands', name: 'Fists', dmg: 26, rate: .42, reach: 15, r: 14 },
  { id: 'knuckles', name: 'Brass knuckles', dmg: 38, rate: .4, reach: 15, r: 14, price: 60, at: 'tools', text: 'Fists, but serious.' },
  { id: 'bat', name: 'Baseball bat', dmg: 42, rate: .58, reach: 19, r: 17, stun: 1.1, len: 14, c: '#a5743f', price: 90, at: 'tools', text: 'Knocks people down for a second.' },
  { id: 'knife', name: 'Pocket knife', dmg: 46, rate: .28, reach: 15, r: 13, len: 5, c: '#c9d0d4', price: 120, at: 'tools', text: 'Very fast. Nobody hears it.', quiet: 1 },
  { id: 'crowbar', name: 'Crowbar', dmg: 45, rate: .46, reach: 17, r: 15, len: 10, c: '#7e2620' },
  { id: 'machete', name: 'Machete', dmg: 72, rate: .5, reach: 19, r: 18, sweep: 1, len: 12, c: '#b9c2c6', price: 650, at: 'tools', text: 'Hits everyone in front of you.' },
  { id: 'sledge', name: 'Sledgehammer', dmg: 115, rate: 1, reach: 20, r: 18, stun: 1.7, sweep: 1, len: 15, c: '#6d5436', head: 1, price: 1400, at: 'tools', text: 'Slow and huge. Doors and glass cases break in one hit.' },
  { id: 'baton', name: 'Stun baton', dmg: 30, rate: .55, reach: 17, r: 15, stun: 2.6, len: 9, c: '#3a6ad0', price: 2200, at: 'guns', hm: 3, text: 'They go down and stay down for a bit.' },
  { id: 'katana', name: 'Katana', dmg: 125, rate: .46, reach: 23, r: 20, sweep: 1, len: 17, c: '#e4ebee', price: 9000, at: 'guns', hm: 5, quiet: 1, text: 'Long reach, clean cut. Hits everyone in front of you.' },
  { id: 'pin', name: 'The Kingpin’s pin', dmg: 110, rate: .62, reach: 21, r: 20, stun: 2, sweep: 1, len: 13, c: '#f0eadc', price: 12000, at: 'boss', text: 'A bowling pin the size of your leg.' },
];
// Gun mods. price is a share of the gun's price (k), never less than min
const MODS = [
  { id: 'sup', name: 'Suppressor', k: .45, min: 220, text: 'Almost silent. Only people right next to you hear it.', ok: g => !g.pellets && !g.quiet && !g.blast && !g.odd },
  { id: 'sight', name: 'Red dot sight', k: .35, min: 150, text: 'Much tighter shots, a bit more range.', ok: g => !g.blast },
  { id: 'mag', name: 'Extended mag', k: .3, min: 140, text: 'Half again as many rounds before you reload.', ok: g => g.mag > 2 },
  { id: 'grip', name: 'Grip', k: .3, min: 140, text: 'Less kick. Swings and reloads faster.', ok: () => true },
  { id: 'ap', name: 'Piercing rounds', k: .5, min: 300, text: 'A quarter more damage, and they go through shields.', ok: g => !g.pellets && !g.blast && !g.odd && !g.ap },
];
// Car upgrades. cost is a share of the car's price, one number per level
const TUNES = [
  { id: 'eng', name: 'Engine', cost: [.14, .22, .34], text: 'More speed and pickup.' },
  { id: 'arm', name: 'Armor', cost: [.1, .18, .28], text: 'Takes more hits before it burns.' },
  { id: 'tire', name: 'Tires', cost: [.08, .14], text: 'Turns harder and slides less.' },
  { id: 'box', name: 'Trunk space', cost: [.09, .15], text: 'Room for one more bag.' },
];
const PAINTS = ['#c22a20', '#e2772b', '#d9b31e', '#3f8a4a', '#2a7f92', '#27508c', '#6a4a9a', '#d987a8', '#e8e4da', '#8b8d8a', '#17181c'];

// What you steal comes in kinds, and every buyer has favorites. 1 = full price
const KINDS = { jewel: { name: 'Jewelry', s: 'Jewelry', c: '#ffe08a' }, tech: { name: 'Electronics', s: 'Electronics', c: '#8fd0ff' }, art: { name: 'Art and antiques', s: 'Art', c: '#e3a8ff' }, hot: { name: 'Contraband', s: 'Contraband', c: '#ff9a7a' }, cash: { name: 'Cash and bonds', s: 'Cash', c: '#9fe08a' } };
// Everybody buys everything. pays = how much of an item's value they give you, in percent, from 50 to 150
// area = which part of town (0 is The Flats), on = the kinds of block they might stand in
const BUYERS = [
  { id: 'pawn', name: 'the pawn shop', l: 'Pawn shop', sign: 'SELL BAGS HERE', area: 0, pays: { tech: 100, jewel: 75, art: 60, hot: 50 }, text: 'Takes anything, but there’s usually somebody who pays more.' },
  { id: 'moth', name: 'Moth', l: 'Moth (contraband)', sign: 'MOTH', area: 1, on: 'YwIyC', pays: { hot: 150, tech: 80, jewel: 65, art: 50 }, text: 'Pays the most for contraband.', shirt: '#3a3f36', hood: true, skin: '#a87050' },
  { id: 'opal', name: 'Opal', l: 'Opal (jewelry)', sign: 'OPAL', area: 2, on: 'DOPcf', pays: { jewel: 150, art: 90, tech: 60, hot: 55 }, text: 'Pays the most for jewelry and gold.', shirt: '#7a3b6c', hair: '#d8d3c6', skin: '#c99773' },
  { id: 'ray', name: 'Radio Ray', l: 'Radio Ray (electronics)', sign: 'RADIO RAY', area: 3, on: 'DOZEH', pays: { tech: 150, hot: 85, jewel: 70, art: 55 }, text: 'Pays the most for electronics.', shirt: '#c18a3a', cap: '#2f4d78', skin: '#8d5a3c' },
  { id: 'finch', name: 'Mr. Finch', l: 'Mr. Finch (art)', sign: 'MR. FINCH', area: 5, on: 'PlaDH', pays: { art: 150, jewel: 115, tech: 65, hot: 50 }, text: 'Pays the most for art and antiques.', shirt: '#2c3440', hair: '#8c8478', skin: '#e0b48f' },
  { id: 'val', name: 'Val', l: 'Val (everything)', sign: 'VAL', area: 7, on: 'jNGDV', pays: { jewel: 140, hot: 120, art: 100, tech: 85 }, text: 'Works out of the back of a casino. Pays best for jewelry.', shirt: '#b3202c', hair: '#6d2f1c', skin: '#e0b48f' },
  { id: 'purser', name: 'the Purser', l: 'The Purser', sign: 'THE PURSER', area: 9, on: 'YwDGl', pays: { hot: 140, tech: 130, art: 120, jewel: 95 }, text: 'If it can go on a boat, he’ll take it.', shirt: '#e8e4da', cap: '#1f2f4a', skin: '#8d5a3c' },
  { id: 'broker', name: 'the Broker', l: 'The Broker', sign: 'THE BROKER', area: 12, on: 'PVOD', pays: { hot: 130, jewel: 125, art: 125, tech: 120 }, text: 'Good money for everything, in one stop.', shirt: '#17181c', hair: '#0f0f12', skin: '#8d5a3c' },
];
// Gangs hold small spots in the rough areas, with a stash worth taking
const GANGS = [{ name: 'Dogtooth', c: '#a8352b', l: '#ff8370', boss: 'Fang', prize: 'fang' }, { name: 'Tidewater', c: '#2a8791', l: '#62d6e2', boss: 'Riptide', prize: 'harpoon' }, { name: 'Nine Pins', c: '#7d4fa8', l: '#c39bff', boss: 'The Kingpin', prize: 'pin' }]; // one gang for each of the first three areas
const TOOLS = [
  { id: 'crowbar', name: 'Crowbar', price: 150, text: 'Smashes things open in half the taps, and hits harder than fists.' },
  { id: 'gloves', name: 'Safecracker’s gloves', price: 900, text: 'Makes the red zone on a safe dial a lot wider.' },
];
// The black market. Almost everything works one time. base = the price in the first neighborhood, keep = yours for good. See dark.js
const BLACK = [
  { id: 'picks', name: 'Lock picks', base: 60, text: 'Opens one locked door without a sound. You also need a set for the safe at the laundromat.' },
  { id: 'cracker', name: 'Code cracker', base: 170, text: 'Sticks to a keypad and finds the code in a few seconds. Nobody hears it.' },
  { id: 'charges', name: 'Breaching charge', base: 240, text: 'Blows open one steel door. Everybody hears it, so be quick.' },
  { id: 'jammer', name: 'Signal jammer', base: 160, text: 'Goes on the alarm box outside a store. No cameras, no calls and no alarm for 75 seconds. On a heist, the cops take 20 seconds longer.' },
  { id: 'steak', name: 'Steak', base: 25, text: 'Medium rare. A guard dog will forget you were ever there.' },
  { id: 'ink', name: 'Dye cleaner', base: 80, text: 'Saves the money when a dye pack goes off. Just have it on you, it works by itself.' },
  { id: 'cutter', name: 'Glass cutter', base: 100, text: 'Opens every glass case in one place without a sound.' },
  { id: 'smoke', name: 'Smoke bomb', base: 110, text: 'Nobody can see you in the smoke. Press 6 to drop it.' },
  { id: 'bang', name: 'Flashbang', base: 120, text: 'Everybody close to you goes down for a few seconds, guards and cops too. Press 7.' },
  { id: 'caller', name: 'Crooked dispatcher', base: 420, text: 'One call, and every cop goes home. It only works while they can’t see you. Press 8.' },
  { id: 'plates', name: 'Fake plates', base: 140, text: 'The cops stop looking for the car you’re in. Press 9 while you’re driving.' },
  { id: 'shot', name: 'Adrenaline shot', base: 300, text: 'When you’re about to go down, you stay on your feet instead. It works by itself.' },
  { id: 'drill', name: 'Vault drill', base: 500, text: 'For one heist. Loud, slow, and goes through anything.' },
  { id: 'emp', name: 'EMP kit', base: 600, text: 'For one heist. The cameras stay off for the first minute.' },
  { id: 'crew', name: 'Masks and radios', base: 350, text: 'For one heist. When the alarm goes off, fewer cops come.' },
  { id: 'nvg', name: 'Night vision', price: 22000, keep: 1, text: 'For when the lights go out. This one’s yours for good.' },
];

// Gerald shows up outside your place when you buy your first home. He puts your crew together.
const GERALD_TEXT = 'Heard you moved up in the world. Name’s Gerald. I’m standing right outside your new place. Come talk to me.';
const GERALD_MEET = [
  ['Gerald', 'There you are. I’m Gerald. I heard about your homeboy, Tino.'],
  ['Gerald', 'Redline. Everybody’s heard of it, and nobody can tell you where it is. I’ve asked. People stop talking and pick up their coats.'],
  ['Gerald', 'Parking meters won’t get him out. A real job will, and nobody pulls off a real job alone.'],
  ['Gerald', 'I know people. Drivers, shooters, hackers, safecrackers. You pay them, I bring them. When it’s time for a heist, we all go together.'],
];
// People you can hire. price = what they want up front, cut = their share of a heist in %. The heists themselves come later.
const CREWMAX = 3; // plus Gerald and you
const CREW = [
  { id: 'dee', name: 'Dee', job: 'Driver', price: 2500, cut: 8, text: 'Drives fine. Never stops talking.', shirt: '#7a3b2c', hair: '#2a1a14', skin: '#8d5a3c' },
  { id: 'otis', name: 'Big Otis', job: 'Shooter', price: 3000, cut: 8, text: 'Loud, slow, hard to knock down.', shirt: '#3d4a38', cap: '#23261f', skin: '#6b4329' },
  { id: 'wren', name: 'Wren', job: 'Hacker', price: 4000, cut: 9, text: 'Learned it all from library computers.', shirt: '#46506e', hood: true, skin: '#e0b48f' },
  { id: 'walt', name: 'Old Walt', job: 'Safecracker', price: 5000, cut: 10, text: 'Bad knees, steady hands.', shirt: '#6b6152', hair: '#b9b4a8', skin: '#c99773' },
  { id: 'marcy', name: 'Marcy', job: 'Driver', price: 28000, cut: 14, text: 'Has never been caught. Not once.', shirt: '#8a6a2c', hair: '#6d2f1c', skin: '#e0b48f', home: 4 },
  { id: 'sloane', name: 'Sloane', job: 'Shooter', price: 34000, cut: 15, text: 'Doesn’t miss. Doesn’t smile.', shirt: '#232529', hair: '#0f0f12', skin: '#a87050', home: 4 },
  { id: 'ines', name: 'Ines', job: 'Hacker', price: 48000, cut: 16, text: 'Can turn off a whole street from a phone.', shirt: '#2f6a70', hair: '#1d1714', skin: '#c99773', home: 7 },
  { id: 'fitz', name: 'Fitz', job: 'Safecracker', price: 60000, cut: 18, text: 'Opens vaults for fun. Will do it for money.', shirt: '#54344e', hair: '#8c8478', skin: '#e0b48f', home: 7 },
];

// Gerald's first job
const JOB_INTRO = [
  ['Gerald', 'Sterling and Sons. Jewelry store down in Southgate. Old money, old locks, new cameras.'],
  ['Gerald', 'First you case it. Walk in like a customer, gun put away. Find every camera, the alarm box, the guard, and the back door, and remember where they are.'],
  ['Gerald', 'Don’t stare too long with somebody watching. When you’ve seen it all, come back and we’ll talk about how.'],
];
const WASH_INTRO = [
  ['Gerald', 'There’s a laundromat up here in the Yards. Squeaky Clean. Nine washers, no customers, and the owner drives a car worth more than the building.'],
  ['Gerald', 'It’s a front. Tidewater runs their dirty money through it, and it all sits in one safe in the back.'],
  ['Gerald', 'This one’s small, so you go in alone. More people means more noise. Look around first. Two cameras, the guard out front, and then go around back. Find the phone box, the back door, and look in the window at that safe.'],
];
const WASH_PLAN = [
  ['Gerald', 'That’s an old pin lock. You can’t drill it, the whole street would hear. You pick it.'],
  ['Gerald', 'The black market down at the docks sells lock picks. Get a set, then go in the back after closing. They can’t call the cops, so they’ll call their own guys. Cut that phone line first if you can.'],
];
const WASH_DONE = [['Gerald', 'Look at that. Clean money, finally. And you didn’t have to split it with anybody. Lay low a while. When you’re ready for something bigger, get yourself a place in Southgate.']];
const JOB_PLAN = [['Gerald', 'Good eyes. So, two ways to do this. Quiet, through the back, after closing. Or loud, through the front, and fast.']];
const JOB_DONE = [['Gerald', 'That’s how it’s done. Clean job, split fair. Lay low for a while. There’s bigger places than Sterling’s.']];

const RADIO_FIRST = [
  'You’re on eighty-eight one, Redeye. This is Late Lou, coming to you live from a room with one working light.',
  'It’s raining like the sky owes somebody money. Drive slow. Or don’t. I’m a radio, not a cop.',
];
const RADIO = [ // he goes through all of these before he repeats one
  'Traffic report: there’s traffic. Weather report: look up.',
  'The mayor says crime is down. The mayor lives behind a gate.',
  'If you lost a dog on Fifth, he’s fine. He’s doing better than me.',
  'Hank’s Hardware is having a sale on crowbars. Second month in a row. Nobody’s asking why.',
  'You ever notice how the streetlights only work on the streets with banks on them?',
  'Caller Denise wants to know who keeps honking on Mercer Street at three in the morning. Denise, it’s me. I’m sorry. I love that horn.',
  'This hour is brought to you by Dot’s Diner. Dot’s Diner: the coffee’s free, if you fix the machine.',
  'My producer says I should say something uplifting. Okay. Elevators. Moving on.',
  'My ex-wife called in tonight. She didn’t request a song. She requested her blender back.',
  'Somebody left a review of this show. One star. Quote, too much talking, end quote. Well, Kevin, this next hour is just for you.',
  'Lost and found: one left shoe, size eleven, on the bridge over the Cut. If you’re out there hopping around, give me a call.',
  'Found out today I’ve been saying my boss’s name wrong for nine years. He never said anything. That’s the saddest part.',
  'A raccoon got into the studio. He’s got better timing than my last co-host, so he’s staying. Say hi, Gary.',
  'Update on Gary the raccoon. He ate the traffic report. So, you know. Look both ways.',
  'Gary the raccoon now gets more fan mail than me. And I’m fine. I’m totally fine.',
  'Tonight’s advice: never buy sushi from a place that also sells tires.',
  'Zippy Mart wants you to know their hot dogs have been spinning since Tuesday. They did not say which Tuesday.',
  'If you’re listening to this in a stolen car: first of all, great taste in radio. Second, check the glove box. You’d be surprised.',
  'The city finally fixed a pothole. One. They cut a ribbon and everything.',
  'I asked the station for a raise. They gave me a chair with all four legs. So, we’re getting there.',
  'Trivia time! What has four wheels and never uses a turn signal? That’s right. All of you.',
  'To whoever spray painted my car: it’s spelled L, O, U. You had one job. Three letters!',
  'Somebody asked me if I ever sleep. Buddy, I’ve been asleep since the second commercial break.',
  'A realtor called in. She says the gang hideout next door is bringing down the neighborhood. Ma’am. Have you seen the neighborhood?',
  'Tonight’s sponsor is Nine Pins Bowling. The shoes are free. Don’t ask what’s in the lockers.',
  'The Dogtooth boys wrote in to say they are not a gang. They’re a club, for people who own too many bats.',
  'Squeaky Clean Laundromat. Nine washers, zero customers, eleven million in profit. Good for them.',
];
const RADIO_RAIN = [
  'Weather for The Flats: wet. Weather for Founders Hill: seventy-four, and smug.',
  'Real estate minute. A garage in The Flats just sold for more than my house. It leaks. It leaks more than my house.',
];
const RADIO_SUN = [
  'I can see Founders Hill from my window. They have grass up there. On purpose!',
  'It’s so sunny downtown, the pigeons are wearing little sunglasses. I made that up. But you pictured it.',
  'A coffee downtown costs nine dollars now. For nine dollars, that coffee better drive me home.',
];
const RADIO_HOT = [
  'Lot of sirens out there tonight. If they’re for you, I’d turn left.',
  'Police scanner’s lit up like a pinball machine. Keep your head down.',
  'Police are looking for a suspect described as, quote, driving like an absolute maniac. So, that’s everybody. Good luck, officers.',
  'Ooh, sirens. If that’s you, don’t go home. Don’t go to your mom’s either. They always check your mom’s.',
  'To whoever’s getting chased right now: turn the radio down, you need to focus. No, wait. Up! Turn it up!',
];
const RADIO_TEASE = { // what everybody's talking about, until you've robbed it
  laundry: ['Squeaky Clean Laundromat wants you to know they’re open late. Nobody’s ever seen a customer in there. Cleanest empty room in the city.'],
  jewel: ['Sterling and Sons just put the Sterling Star on display. Biggest diamond in the city. They say it’s very safe. They said it four times.'],
  convoy: ['If you’re driving on the Lower East tonight, watch out for the money truck. Nine tons, never stops, never signals. I respect that a little.'],
  museum: ['The City Museum just got a crown in. A real one. The king doesn’t need it back. He’s been dead for nine hundred years.'],
  train: ['There’s a train that goes through Millbrook every night and never stops. The railroad says it’s carrying corn. Corn doesn’t need that many guards.'],
  printer: ['Somebody on Paper Row is printing at three in the morning. The newspaper says it isn’t them. It smells like money down there. I mean that exactly how it sounds.'],
  casino: ['The Lucky Nine says somebody wins there every nine minutes. They didn’t say who. It’s them. It’s always them.'],
  movie: ['They’re shooting a heist movie over at Silverline. They asked me to play a radio host. I said, is it hard? They said, for you it might be.'],
  yacht: ['Victor Sable’s having a party on his boat tonight. I wasn’t invited. I’m fine. I get seasick, and I hate him.'],
  evidence: ['The police have a building full of everything they ever took from anybody. I left an umbrella on a bus once. I think they’ve got my umbrella.'],
  airport: ['Skyport would like to remind you to get there two hours early. For what? Nobody knows. That’s just what they say now.'],
  bank: ['First Meridian says nobody can break into its new vault. That’s a funny thing to say out loud, on the radio, in this city.'],
};
const RADIO_NEWS = { // things he heard you did
  heist: ['Sterling and Sons got cleaned out tonight. The sons are upset. Sterling’s just impressed.', 'That jewelry store job? No masks, no prints, nothing. Gary, was it you? Gary’s not answering.'],
  convoy: ['Somebody hit the money truck tonight. With a garbage truck. I’ve been doing this for thirty years and I’ve never been this happy.', 'Police found the money truck with its doors blown off. The driver’s fine. He asked if this means he gets tomorrow off.'],
  museum: ['The crown’s gone, folks. The museum says they had lasers, guards and cameras. What they don’t have, as of tonight, is a crown.', 'The City Museum is asking whoever took the crown to please bring it back. They said please twice. I’d at least think about it.'],
  train: ['That night train pulled in this morning with nothing on it. The railroad says it was full when it left. Gold doesn’t fall off, folks.', 'A farmer in Millbrook called in. He says a man jumped onto a moving train from a pickup truck. I said, sir, that’s the best call I’ve had all year.'],
  printer: ['If somebody hands you a hundred dollar bill tonight and it’s still warm, don’t ask questions. And blow on it.', 'The bank says there’s a lot of fake money going around. Then they said it’s nicer than the real money. They sounded jealous.'],
  casino: ['Somebody robbed the Lucky Nine. The house always wins, they say. Well. Not at two in the morning, when the house is tied to a chair.', 'The owner of the Lucky Nine says he’ll be open again tomorrow. He asked everybody to please bring money.'],
  movie: ['There was a real robbery on a movie set tonight, and nobody noticed for forty minutes. They thought it was a really good second half.', 'The director at Silverline says the robbers can’t leave town. He needs them for one more scene.'],
  yacht: ['Victor Sable’s boat is at the bottom of the harbor tonight. Everybody’s fine. The band kept playing. That’s what I heard. I like that band.', 'If you find a yacht, call Victor Sable. It’s about a hundred feet long, and it’s about a hundred feet down.'],
  evidence: ['Somebody robbed the police. In police uniforms. So the police are looking for the police. I need to lie down.', 'The evidence building got cleaned out. So if they ever took anything from you, go home and check your porch.'],
  airport: ['A car drove into the back of a plane at Skyport tonight. While it was moving. The airport says your flight may be late.', 'Pilots at Skyport say a man jumped out of their plane with a bag and waved. He waved, folks. Good manners.'],
  bank: ['First Meridian got robbed. First Meridian. I need a minute. I’m going to play a song and just sit here.', 'Police say the First Meridian crew went down the drain. That’s not a joke about the case. They went down an actual drain.'],
  bust: ['Somebody just made bail. Welcome back. The city missed you. The city has a very short memory.'],
  kia: ['Somebody had a rough night in the emergency room. Drink some water. Buy a vest. Not necessarily in that order.'],
  home: ['Word is somebody moved up in the world. Good for you. Don’t forget us little people. Or our phone number.'],
  gang: ['A fight broke out on gang turf tonight. Police asked for witnesses. Everybody was, quote, tying their shoes.'],
  laundry: ['Somebody robbed the Squeaky Clean Laundromat tonight. The owner says there was no money in there. Then he asked if anybody’s seen his money.', 'Police stopped by Squeaky Clean to ask about the break-in. The owner said, what break-in. So that’s that solved.'],
  den0: ['Somebody cleaned out the Dogtooth hideout tonight. Word is they’re looking for a new place. And a dentist.'],
  den1: ['It’s low tide for Tidewater, folks. Somebody emptied their whole hideout. I’ve been waiting years to say that.'],
  den2: ['The Nine Pins hideout got hit tonight. Every last one of them went down. That’s a strike, folks. I’ll see myself out.'],
  engine: ['To the guy with the new engine: we can hear you. Everyone can hear you. My plants can hear you.'],
};
