// REDLINE - prices, homes, cars, guns, tools, the black market and the radio.
// This is the easiest file to tweak. Change a number, save, reload.
'use strict';

const INTRO = [
  ['You’re out', 'Four years inside. You walk out with a pistol, a junk car, and a garage that smells like oil and rain.'],
  ['Tino', 'Your homeboy’s still locked up, somewhere in the inner city. You can’t even get in there yet. So start small, and work your way up.'],
];
const ENDING = [
  ['The inner city', 'You made it. Top floor, big windows, the whole thing. And Tino’s somewhere in these streets.'],
  ['Getting him out', 'That takes a real heist and real gear. It’s coming. Until then, the whole city is yours.'],
];

// Every home you buy opens more of the city, and the places there are worth more.
// opens = neighbourhoods it unlocks (names come from districtAt in map.js)
const HOMES = [
  { name: 'Crummy garage', price: 0, opens: ['The Flats'], text: 'It leaks. It’s yours.', hits: 'Trailers, corner shops, parking meters' },
  { name: 'Trailer in the Yards', price: 3500, opens: ['Northside Yards'], text: 'Two rooms and a door that locks.', hits: 'Warehouses, the docks, the black market' },
  { name: 'Southgate apartment', price: 12000, opens: ['Southgate'], text: 'Real walls. Loud neighbors.', hits: 'Houses, the motel, liquor stores, offices' },
  { name: 'Lower East rowhouse', price: 35000, opens: ['The Cut', 'Lower East', 'Sundown Beach'], text: 'Across the river. Things look different over here.', hits: 'Better houses, Zippy Mart, ATMs' },
  { name: 'Hill house', price: 90000, opens: ['Founders Hill', 'Eastbank'], text: 'A driveway, a view, and neighbors with alarms.', hits: 'The manor, the museum, the nightclub' },
  { name: 'Inner city condo', price: 250000, opens: ['Downtown'], text: 'Top floor, right in the middle of it all.', hits: 'Jewelers, big offices, the bank' },
];
const WORTH = [1, 3, 4.5, 9, 18, 32]; // how much richer loot gets with each home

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
  police: { name: 'Police car', L: 45, W: 20, acc: 225, max: 262, turn: 2.9, hp: 130, trunk: 2, val: 0, price: 0 },
};
const topSpeed = k => 1 / (1 / k.max + .15 / k.acc); // what it really reaches on the road
const USED_LOT = ['hatch', 'sedan', 'wagon', 'pickup', 'van', 'muscle'], APEX = ['suv', 'coupe', 'sport', 'lux', 'super', 'hyper'];
const TRAFFIC = [ // what people drive in each part of town, poorest first
  ['junker', 'junker', 'junker', 'hatch', 'hatch', 'sedan', 'pickup'],
  ['junker', 'hatch', 'sedan', 'pickup', 'pickup', 'van', 'van'],
  ['junker', 'hatch', 'sedan', 'sedan', 'wagon', 'pickup', 'van', 'muscle'],
  ['hatch', 'sedan', 'wagon', 'suv', 'muscle', 'coupe', 'van', 'sedan'],
  ['sedan', 'suv', 'suv', 'lux', 'coupe', 'coupe', 'sport', 'wagon'],
  ['lux', 'suv', 'coupe', 'sport', 'sport', 'super', 'sedan', 'lux'],
];

// Guns. turn = how fast it swings toward your mouse, lower is heavier. hand = handgun. len = how long it looks.
const GUNS = [
  { id: 'fists', name: 'Fists', melee: 1, dmg: 26, rate: .42, turn: 7 },
  { id: 'pistol', name: 'Pistol', dmg: 24, rate: .2, mag: 12, spread: .03, turn: 4.4, reload: 1.1, kick: 2, car: 1, hand: 1, len: 6, price: 300, ammo: 24, ammoCost: 30 },
  { id: 'revolver', name: 'Revolver', dmg: 58, rate: .55, mag: 6, spread: .015, turn: 3.7, reload: 1.7, kick: 6, car: 1, hand: 1, len: 7.5, price: 900, ammo: 18, ammoCost: 45 },
  { id: 'sawed', name: 'Sawed-off', dmg: 14, pellets: 9, rate: .45, mag: 2, spread: .3, turn: 3.6, reload: 1.3, kick: 8, car: 1, hand: 1, len: 9, snd: 'shotgun', wood: 1, price: 1400, ammo: 12, ammoCost: 50 },
  { id: 'machine', name: 'Machine pistol', dmg: 13, rate: .065, mag: 20, spread: .11, turn: 4, reload: 1.2, kick: 1.6, auto: 1, car: 1, hand: 1, len: 7, snd: 'smg', price: 2200, ammo: 60, ammoCost: 60 },
  { id: 'cannon', name: 'Hand cannon', dmg: 85, rate: .6, mag: 7, spread: .02, turn: 3.1, reload: 1.6, kick: 9, car: 1, hand: 1, len: 8.5, snd: 'revolver', price: 7500, ammo: 14, ammoCost: 90 },
  { id: 'smg', name: 'SMG', dmg: 16, rate: .075, mag: 30, spread: .08, turn: 3.5, reload: 1.5, kick: 1.6, auto: 1, car: 1, len: 9, price: 3200, ammo: 60, ammoCost: 60 },
  { id: 'shotgun', name: 'Pump shotgun', dmg: 13, pellets: 7, rate: .8, mag: 6, spread: .17, turn: 2.6, reload: 1.9, kick: 7, len: 15, wood: 1, price: 4000, ammo: 12, ammoCost: 50 },
  { id: 'rifle', name: 'Rifle', dmg: 34, rate: .11, mag: 30, spread: .035, turn: 2, reload: 1.9, kick: 3, auto: 1, len: 16, price: 11000, ammo: 60, ammoCost: 120 },
  { id: 'autoshot', name: 'Auto shotgun', dmg: 12, pellets: 7, rate: .28, mag: 12, spread: .19, turn: 2.1, reload: 2.4, kick: 6, auto: 1, len: 15, snd: 'shotgun', price: 24000, ammo: 24, ammoCost: 110 },
  { id: 'marksman', name: 'Marksman rifle', dmg: 120, rate: .9, mag: 8, spread: .004, turn: 1.6, reload: 2.2, kick: 8, far: 1.7, len: 21, snd: 'revolver', wood: 1, price: 30000, ammo: 16, ammoCost: 160 },
  { id: 'lmg', name: 'Light machine gun', dmg: 30, rate: .085, mag: 100, spread: .07, turn: 1.2, reload: 3.4, kick: 3, auto: 1, len: 19, snd: 'rifle', price: 52000, ammo: 100, ammoCost: 260 },
];
const TOOLS = [
  { id: 'crowbar', name: 'Crowbar', price: 150, text: 'Smashes things open in half the taps, and hits harder than fists.' },
  { id: 'gloves', name: 'Safecracker’s gloves', price: 900, text: 'Makes the red zone on a safe dial a lot wider.' },
];
// Heist supplies. You can buy them now; the heists that use them come later.
const BLACK = [
  { id: 'crew', name: 'Masks and radios', price: 9000, text: 'So nobody knows your face or hears your plan.' },
  { id: 'cutter', name: 'Glass cutter', price: 14000, text: 'Opens a case without a sound.' },
  { id: 'nvg', name: 'Night vision', price: 22000, text: 'For when the lights go out.' },
  { id: 'jammer', name: 'Signal jammer', price: 32000, text: 'Kills alarms and phones for a while.' },
  { id: 'cloner', name: 'Keycard cloner', price: 40000, text: 'Copies a guard’s card from across the room.' },
  { id: 'drill', name: 'Vault drill', price: 55000, text: 'Loud, slow, and goes through anything.' },
  { id: 'charges', name: 'Breaching charges', price: 70000, text: 'For the doors a drill won’t open.' },
  { id: 'emp', name: 'EMP kit', price: 95000, text: 'Drops the power to a whole building.' },
];

// Gerald shows up outside your place when you buy your first home. He puts your crew together.
const GERALD_TEXT = 'Heard you moved up in the world. Name’s Gerald. I’m standing right outside your new place. Come talk to me.';
const GERALD_MEET = [
  ['Gerald', 'There you are. I’m Gerald. I heard about your homeboy, Tino.'],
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
  { id: 'marcy', name: 'Marcy', job: 'Driver', price: 28000, cut: 14, text: 'Has never been caught. Not once.', shirt: '#8a6a2c', hair: '#6d2f1c', skin: '#e0b48f', home: 3 },
  { id: 'sloane', name: 'Sloane', job: 'Shooter', price: 34000, cut: 15, text: 'Doesn’t miss. Doesn’t smile.', shirt: '#232529', hair: '#0f0f12', skin: '#a87050', home: 3 },
  { id: 'ines', name: 'Ines', job: 'Hacker', price: 48000, cut: 16, text: 'Can turn off a whole street from a phone.', shirt: '#2f6a70', hair: '#1d1714', skin: '#c99773', home: 4 },
  { id: 'fitz', name: 'Fitz', job: 'Safecracker', price: 60000, cut: 18, text: 'Opens vaults for fun. Will do it for money.', shirt: '#54344e', hair: '#8c8478', skin: '#e0b48f', home: 4 },
];

const RADIO_FIRST = [
  'You’re on eighty-eight one, Redeye. This is Late Lou, coming to you live from a room with one working light.',
  'It’s raining like the sky owes somebody money. Drive slow. Or don’t. I’m a radio, not a cop.',
];
const RADIO = [
  'Traffic report: there’s traffic. Weather report: look up.',
  'The mayor says crime is down. The mayor lives behind a gate.',
  'If you lost a dog on Fifth, he’s fine. He’s doing better than me.',
  'Hank’s Hardware is having a sale on crowbars. Second month in a row. Nobody’s asking why.',
  'You ever notice how the streetlights only work on the streets with banks on them?',
];
const RADIO_HOT = [
  'Lot of sirens out there tonight. If they’re for you, I’d turn left.',
  'Police scanner’s lit up like Christmas. Keep your head down.',
];
