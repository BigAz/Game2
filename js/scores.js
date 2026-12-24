// REDLINE - the big scores. Every chapter has one, and it pays for about half of the next home.
// hm = the home you need. pay = everything in there added up. prize = something you can't buy anywhere.
// setups: what you do before the night. must: 1 means you can't go without it, the rest make the night easier.
//   case  look around the place          fetch  get a piece of gear: buy it, or take it from the people who have it
//   steal bring Gerald a certain ride     mark   pick somebody's pocket        tail  follow a truck       cut  break a few boxes
// banter = what gets said on the ride there. head and sub = the front page the next morning.
'use strict';
const JOBS = {
  laundry: {
    hm: 1, place: 'Squeaky Clean Laundromat', title: 'Dirty Money', say: 'Everybody thinks it’s just a laundromat. That’s the whole idea.', name: 'Squeaky Clean, the laundromat', short: 'Squeaky Clean', pay: 10500, solo: 1, cams: 2, box: 'Phone box', cut: 'Cut the phone line', news: 'laundry', back: 1,
    text: 'A gang called Tidewater washes its money here. It all sits in one safe. You go in alone, and nobody takes a cut.', prize: { id: 'van', name: 'The laundry van', text: 'Holds 8 bags. Nobody ever looks at it twice.' },
    setups: [
      { id: 'case', type: 'case', must: 1, name: 'Look around', text: 'Walk in like a customer with your gun away. Point at things and hold still to remember them.', perk: 'You’ll know where every camera is.' },
      { id: 'picks', type: 'fetch', gear: 'picks', must: 1, name: 'Get lock picks', text: 'The black market sells them. Or take a set off the Tidewater guys, if you like a fight.', perk: 'Opens the safe.', g: 1, n: 3 },
      { id: 'ride', type: 'steal', car: 'washvan', name: 'Take their van', text: 'Squeaky Clean has its own van, with a driver who isn’t paying attention. Bring it to me.', perk: 'The guy out back will wave you right in.' }],
    pitch: [['Gerald', 'You want something bigger than parking meters? Squeaky Clean, up here in the Yards. Nine washers and no customers.'], ['Gerald', 'It’s a front. Tidewater runs all their money through that place, and it sits in one safe until somebody picks it up.'], ['Gerald', 'We’re going to pick it up first. But not today. Today we get ready.']],
    ready: 'That’s all of it. Come see me. Tonight’s the night.', banter: [['Gerald', 'You’re on your own in there, but I’ll be in your ear the whole time.'], ['Gerald', 'Their guy comes to collect at midnight. Be gone before that.'], ['Gerald', 'Start up a washer if you need some noise. Nobody hears anything over nine washers.']],
    done: 'Clean money, finally. And you didn’t have to split it with anybody. That’s most of an apartment in Southgate right there.', head: 'LAUNDROMAT CLEANED OUT', sub: 'Owner says nothing was taken, asks for it back',
  },
  jewel: {
    hm: 2, place: 'Sterling & Sons', title: 'The Sterling Star', say: 'One diamond. One vault. And doors that only close.', name: 'Sterling & Sons, the jewelry store', short: 'Sterling & Sons', pay: 36000, star: .35, cams: 3, box: 'Alarm box', cut: 'Cut the alarm', news: 'heist', back: 1, ways: 1,
    text: 'The biggest diamond in Southgate sits in their vault, and there’s a whole store in front of it.', prize: { id: 'gold', name: 'Old Sterling’s pistol', text: 'Solid gold, and it hits like a truck. He kept it under the counter.' },
    setups: [
      { id: 'case', type: 'case', must: 1, name: 'Look around', text: 'Walk in like a customer with your gun away. Find the cameras, the alarm box, the guard and the back door.', perk: 'You’ll know where every camera is.' },
      { id: 'ride', type: 'steal', car: 'tow', must: 1, name: 'Get a tow truck', text: 'When their alarm goes off, steel shutters come down. We need something that goes through steel.', perk: 'Your way out.' },
      { id: 'lines', type: 'cut', n: 3, name: 'Cut the phone lines', text: 'Three phone boxes around the store. Cut all of them before the phone company notices.', perk: 'Cops take 30 seconds longer.' },
      { id: 'key', type: 'mark', who: 'The manager', name: 'Lift the manager’s key', text: 'He takes a walk every day with the vault key in his back pocket. Get behind him and take it.', perk: 'The vault opens right away.' }],
    pitch: [['Gerald', 'Sterling and Sons. Down here in Southgate. You know what’s in that vault? The Sterling Star. Biggest diamond this side of the river.'], ['Gerald', 'Thing is, when their alarm goes off, steel shutters drop on every window and every door. You get locked in with the cops outside.'], ['Gerald', 'So we bring our own door. Get everything ready, and we’ll go in together.']],
    ready: 'That’s everything for the Sterling job. Come see me. Bring whoever you trust.', banter: [['Driver', 'I’ll be outside with the tow truck. When you hear me honk, get away from the front window.'], ['Shooter', 'If anybody pulls a gun in there, let me worry about it.'], ['Hacker', 'I can loop their cameras for a bit. Not forever.'], ['Safecracker', 'I’ve waited years to meet that vault.'], ['Gerald', 'Grab everything you can before you touch the Star. Once you lift it, the shutters drop.']],
    done: 'You should’ve seen their faces when that truck came through the window. That’s half a rowhouse across the river, friend. Now go get the other half.', head: 'STAR STOLEN', sub: 'Tow truck found parked inside jewelry store',
  },
  convoy: {
    hm: 3, place: '', title: 'The Money Truck', say: 'Nine tons of steel, and it’s never once been late.', name: 'The money truck', short: 'the money truck', pay: 95000, news: 'convoy',
    text: 'Every night an armored truck drives across the Lower East with two cars guarding it. One night it won’t get there.', prize: { id: 'truck', name: 'The money truck', text: 'It’s yours now. Slow, ugly, and nearly impossible to stop.' },
    setups: [
      { id: 'route', type: 'tail', car: 'armor', must: 1, name: 'Follow the truck', text: 'It’s out driving right now. Stay close enough to see it, and far enough that they don’t see you.', perk: 'You’ll know which way it goes.' },
      { id: 'ride', type: 'steal', car: 'garbage', must: 1, name: 'Get a garbage truck', text: 'That truck weighs nine tons. You’re not stopping it with a Pico. Bring me something heavy.', perk: 'Hits it hard enough to stop it.' },
      { id: 'boom', type: 'fetch', gear: 'charges', name: 'Get breaching charges', text: 'The black market has them. So do some guys by the river who really shouldn’t.', perk: 'Blows the back doors off in seconds.', g: 2, n: 4 },
      { id: 'radio', type: 'cut', n: 3, name: 'Break the police radio', text: 'Three relay boxes carry it. Break all of them before somebody fixes the first one.', perk: 'Cops take 30 seconds longer.' }],
    pitch: [['Gerald', 'Banks are hard. You know what’s easier? The truck that brings them the money.'], ['Gerald', 'Nine tons, two guards inside, two cars around it. It never stops. So you make it stop.'], ['Gerald', 'Learn the route first. Then find something bigger than a truck to hit it with.']],
    ready: 'The truck rolls tonight. So do we. Come see me.', banter: [['Driver', 'Hit it from the side. The front’s solid steel.'], ['Shooter', 'I’ll take the guards. You take the wheel.'], ['Gerald', 'Once those doors open, somebody’s going to call it in. Bag it fast.'], ['Hacker', 'If anything in there’s got a tracker on it, I’ll need a minute.']],
    done: 'They had nine tons of steel and we had a garbage truck. I’m going to tell people about this when I’m old. Older.', head: 'NINE TONS, NO MONEY', sub: 'Armored truck hit by garbage truck, police call it trash',
  },
  museum: {
    hm: 4, place: 'City Museum', title: 'The Crown', say: 'Nobody’s worn that crown in nine hundred years. That ends tonight.', name: 'The City Museum', short: 'the museum', pay: 215000, star: .5, cams: 3, box: 'Power box', cut: 'Cut the power', news: 'museum',
    text: 'A king’s crown, in a room full of lasers, in a building full of guards. You go in with the lights off.', prize: { id: 'crown', name: 'The crown', text: 'Gerald’s buyer only wanted the jewels out of it. You get to wear the rest.' },
    setups: [
      { id: 'case', type: 'case', must: 1, name: 'Take the tour', text: 'It’s open during the day. Look at the art. Look at everything else more.', perk: 'You’ll know where every camera is.' },
      { id: 'nvg', type: 'fetch', gear: 'nvg', must: 1, name: 'Get night vision', text: 'We’re killing the power, so you need to see in the dark. Buy it, or borrow it from somebody armed.', perk: 'You can see. They can’t.', g: 2, n: 4 },
      { id: 'suit', type: 'mark', who: 'The night guard', name: 'Steal a guard’s badge', text: 'One of the night guards walks to work. Get behind him and take his badge.', perk: 'Guards take a lot longer to notice you.' },
      { id: 'fake', type: 'fetch', gear: 'fake', only: 1, name: 'Get the fake crown', text: 'Somebody made a perfect copy, and some bad people are holding it. Take it from them.', perk: 'Swap it in and the plate never knows.', g: 0, n: 5 }],
    pitch: [['Gerald', 'You ever been to a museum? Me neither. But they’ve got a crown in there worth more than this whole hill.'], ['Gerald', 'Lasers run on their own battery. The guards don’t. We cut the power and they’re walking around in the dark.'], ['Gerald', 'The crown sits on a plate that feels weight. Lift it wrong and the whole building wakes up. So we plan this one right.']],
    ready: 'Everything’s here. I even wore a nice shirt. Come see me and we’ll go to the museum.', banter: [['Hacker', 'Backup power comes on by itself after a while. I can’t stop that.'], ['Safecracker', 'Slow hands on that plate. Slower than you think.'], ['Shooter', 'No shooting till it goes wrong. Then a lot of shooting.'], ['Gerald', 'I’m hearing somebody else asked about that crown this week. Don’t like that.']],
    done: 'A king wore that thing. Now some guy from the Flats does. Look around, you can see the whole inner city from up here. That’s next.', head: 'WHO TOOK THE CROWN?', sub: 'Museum opens new exhibit, it’s an empty box',
  },
  bank: {
    hm: 5, place: 'First Meridian Bank', title: 'First Meridian', say: 'Some people look at that building and see a bank. You’ve been looking at it since the day you got out.', name: 'First Meridian Bank', short: 'First Meridian', pay: 900000, heap: 1, cams: 3, box: 'Alarm box', cut: 'Cut the alarm', news: 'bank', get tino() { return tale().out; },
    get text() { return 'The big one. Everybody in this city has tried it. Nobody has walked out.' + (tale().out ? ' Tino’s coming with you.' : ''); }, prize: { id: 'gold1', name: 'Gold Redline', text: 'The fastest car in the city, painted gold. There’s only one.' },
    setups: [
      { id: 'case', type: 'case', must: 1, name: 'Open an account', text: 'Walk in, act rich, look around. Find the cameras, the alarm box, a guard and the vault.', perk: 'You’ll know where every camera is.' },
      { id: 'drill', type: 'fetch', gear: 'drill', must: 1, name: 'Get a vault drill', text: 'Nothing else goes through that door. The black market has one. So does somebody else.', perk: 'Opens the vault. Slowly.', g: 1, n: 5 },
      { id: 'ride', type: 'steal', car: 'swat', name: 'Take a SWAT van', text: 'Police keep one parked. If we leave in it, half of them won’t know who to chase.', perk: 'Waits for you at the end of the tunnel. Fewer cops follow you.' },
      { id: 'power', type: 'cut', n: 4, name: 'Break the street boxes', text: 'Four boxes run the traffic lights downtown. Break them all and every cop is stuck in traffic.', perk: 'Cops take 30 seconds longer.' }],
    get pitch() { return [['Gerald', tale().out ? 'So. You made it to the top floor. And Tino’s out, eating burgers like it’s his job. You could stop right here.' : 'So. You made it to the top floor. And Tino’s still in there, wherever there is. I haven’t forgotten either.'], ['Gerald', 'Or you could look out that window. First Meridian. You can see it from your bed. I know you’ve been looking at it.'], ['Gerald', 'Everybody goes in fine. Nobody gets out, because there’s one front door and a hundred cops. Good thing there’s a storm drain under the vault.'], tale().out ? ['Tino', 'I’m not sitting this one out. I owe you.'] : ['Gerald', 'Word is, one of Redline’s five numbers is sitting in that vault too. So this one’s for you. And then you go get him.']]; },
    ready: 'I never thought I’d say this. We’re ready for First Meridian. Come see me.', banter: [['Tino', 'You know what I missed in there? This. Not the robbing. The company.'], ['Safecracker', 'The drill jams. They all jam. When it does, fix it fast.'], ['Shooter', 'They’ll come in through the front. All of them.'], ['Gerald', 'Fill every bag. We only get to do this one time. Well. Every so often.']],
    done: 'That’s it. That’s the one people write songs about. You came out of prison with forty bucks. Look at you now.', head: 'FIRST MERIDIAN FALLS', sub: 'Bank says it was closed anyway',
  },
};
const GO_AGAIN = [['Gerald', 'They put it all back like nothing happened. New locks, same people. You want to go again?']];
const PRIZES = Object.entries(JOBS).map(([id, q]) => ({ ...q.prize, job: id })), wonPrize = id => { const q = PRIZES.find(z => z.id === id); return !!q && !!didOf(q.job).p; };
const scoreNow = () => Object.keys(JOBS).filter(id => JOBS[id].hm <= st.hm).pop(), setupsOf = id => JOBS[id].setups; // the one everybody's waiting for
const HELP = { Driver: 'Drives the getaway. Rides are faster and the truck shows up sooner.', Shooter: 'Covers you and draws fire.', Hacker: 'Cameras start off, and cops take longer.', Safecracker: 'Opens vaults and fixes drills quicker than you can.' };
