// REDLINE - story, jobs, radio, shops, guns. This is the easiest file to tweak.
'use strict';

const INTRO = [
  ['County jail, 9:04 PM', 'Four years, two months. They hand you a bag with your jacket, eleven dollars and a dead phone.'],
  ['Tino', 'You and Tino went down the same night. Same job, same car. You got a sentence. Tino got moved, and nobody will say where.'],
  ['One word', 'You asked every guard and every lawyer. The only answer you ever got was one word: Redline.'],
  ['Outside', 'Nines left a car by the gate, keys in the visor. Go home. Then go find your homeboy.'],
];

// Each job: where it is, what you grab, what it pays, and what gets said.
const JOBS = [
  {
    meet: { block: [6, 1], at: [15.5, 27], name: 'Founders Park' }, // where Nines waits: city block, then tiles inside it
    lookout: 'One clerk, nobody else. In and out.', // what Nines says when you get there
    id: 'pawn', title: 'Second Chance', place: 'Second Chance Pawn', grab: 'Tino’s chain', hold: 1.6, pay: 600,
    brief: 'Tino’s mom sold his chain to the pawn shop to pay the lawyer. Go get it back. Clean out the register while you’re in there.',
    tip: 'Aim your gun at the clerk and he’ll put his hands up.',
    done: 'That’s the one. Look at the clasp. He scratched a number in it, some kind of case number. I’ll ask around. Asking costs money.',
    radio: 'Somebody hit Second Chance Pawn tonight. Owner says they took one chain and walked past the gold ones. That ain’t greed, folks. That’s personal.',
  },
  {
    meet: { block: [5, 6], at: [15, 28], name: 'the parking lot in Lower East' },
    lookout: 'Clerk’s up front. Lockbox is in the back.',
    id: 'mart', title: 'Zippy Mart', place: 'Zippy Mart', grab: 'the lockbox', hold: 2.2, pay: 1100,
    brief: 'My guy at the courthouse wants a thousand to run that number. Zippy Mart keeps a lockbox in the back room. Two registers up front too.',
    tip: 'The back room is locked. Kick the door in, or buy a crowbar at Hank’s to do it fast.',
    done: 'He ran it. The file is sealed. Not court sealed, state sealed. He saw one name on it: Sal Moretto. Sal owns Lucky Liquor.',
    radio: 'Zippy Mart’s on the news again. The clerk told police they were very polite about it. Lock your back doors, people. And your front ones.',
  },
  {
    meet: { block: [3, 0], at: [15, 28], name: 'the docks' },
    lookout: 'Guard’s by the counter, and he’s armed.',
    id: 'liquor', title: 'Lucky Liquor', place: 'Lucky Liquor', grab: 'Sal’s ledger', hold: 2.6, pay: 2200,
    brief: 'Sal moves people for the state, off the books. He writes it all in a ledger in his office. He’s got muscle on the floor, so don’t walk in broke. Buy something first.',
    tip: 'Look through the windows first and see where the guard is standing.',
    done: 'Page nine: Tino’s number, and that word. Redline’s not a place on any map. It’s a set of files, and the files say where they keep people like him.',
    radio: 'Lucky Liquor, robbed. Nothing off the shelves. Now why rob a liquor store and leave thirsty? Somebody in this city is looking for something.',
  },
];
const CHAPTER_END = [
  ['End of chapter one', 'Redline is the files. Get the files, find Tino. Then break him out of wherever he is.'],
  ['What’s next', 'Files like that sit behind real doors: vaults, cameras, guards. You’ll need more money and bigger guns.'],
  ['The city’s still open', 'Keep robbing, keep earning. Nines will call.'],
];

const HOST = 'Late Lou', STATION = '88.1 Redeye';
const RADIO_FIRST = [
  'You’re on eighty-eight one, Redeye. This is Late Lou, coming to you live from a room with one working light.',
  'County let a few out tonight. If that’s you, and you’re hearing this: welcome back. Rent went up. Everything else went down.',
  'It’s raining like the sky owes somebody money. Drive slow. Or don’t. I’m a radio, not a cop.',
];
const RADIO = [
  'Caller says there’s a building down south with no sign and a real tall fence. I said, what do they do there? He hung up. Or somebody hung up for him.',
  'Traffic report: there’s traffic. Weather report: look up.',
  'The mayor says crime is down. The mayor lives behind a gate.',
  'If you lost a dog on Fifth, he’s fine. He’s doing better than me.',
  'Got a letter from a listener inside. Says they play this show on the block after lights out. This next minute of quiet is for you, brother.',
  'Hank’s Hardware is having a sale on crowbars. Second month in a row. Nobody’s asking why.',
  'You ever notice how the streetlights only work on the streets with banks on them?',
  'Word I keep hearing is Redline. Nobody says it twice. If you know, you know. If you don’t, sleep better than I do.',
  'Somebody told me a man’s only as good as the friends who come back for him. I don’t know who that’s for. It’s for somebody.',
];
const RADIO_HOT = [
  'Lot of sirens out there tonight. If they’re for you, I’d turn left.',
  'Police scanner’s lit up like Christmas. Keep your head down.',
];

// turn = how fast the gun swings toward your mouse (radians per second). Lower is heavier.
const GUNS = [
  { id: 'fists', name: 'Fists', melee: 1, dmg: 26, rate: .42, turn: 7 },
  { id: 'pistol', name: 'Pistol', dmg: 24, rate: .2, mag: 12, spread: .03, turn: 4.4, reload: 1.1, kick: 2, car: 1, hand: 1, price: 300, ammo: 24, ammoCost: 30 },
  { id: 'revolver', name: 'Revolver', dmg: 58, rate: .55, mag: 6, spread: .015, turn: 3.7, reload: 1.7, kick: 6, car: 1, hand: 1, price: 900, ammo: 18, ammoCost: 45 },
  { id: 'smg', name: 'SMG', dmg: 15, rate: .075, mag: 30, spread: .085, turn: 3.5, reload: 1.5, kick: 1.6, auto: 1, car: 1, price: 1200, ammo: 60, ammoCost: 60 },
  { id: 'shotgun', name: 'Shotgun', dmg: 13, pellets: 7, rate: .8, mag: 6, spread: .17, turn: 2.6, reload: 1.9, kick: 7, price: 1800, ammo: 12, ammoCost: 50 },
  { id: 'rifle', name: 'Rifle', dmg: 34, rate: .11, mag: 30, spread: .035, turn: 2, reload: 1.9, kick: 3, auto: 1, price: 4500, ammo: 60, ammoCost: 120 },
];
const TOOLS = [
  { id: 'crowbar', name: 'Crowbar', price: 150, text: 'Opens locked doors in under a second and hits harder than fists.' },
  { id: 'gloves', name: 'Safecracker’s gloves', price: 900, text: 'Makes the red zone on a safe dial a lot wider.' },
];
