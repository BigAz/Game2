# Redline

A gritty top-down open-world crime sandbox that runs in the browser. You just got out of prison with a pistol, a junk car and a crummy garage. Rob small, sell it at the pawn shop, move up, and work your way to the inner city, where your homeboy Tino is locked up.

**Play it here:** https://bigaz.github.io/Game2/

Three save files, plus one online game you share with a friend, all kept in your browser.

## Playing online
1. One person picks **Play with a friend**, then **Host a game**, and gets a 4-letter room code.
2. The other person picks **Play with a friend**, then **Join a game**, and types the code. There's no save file to pick.

- Online play is one save for the two of you, separate from the single player files. You share the safe, homes, guns, tools, Gerald, the crew and the car. What you carry on you is your own, and so is your pocket cash.
- Whatever either of you puts in the safe belongs to both of you, and either of you can take it out. That's how you save up for a home together.
- You can own several cars, but only one is out at a time.
- Both devices keep a copy of the online save, so either of you can host next time.
- Each player has their own wanted level. You only share it if you were in on the crime: next to each other, in the building being robbed, or seen in the same car. Going down clears yours.
- Your own character, car and shooting run on your own device, so moving never waits on the internet, whether you host or join.
- Press F at your friend's car to ride along. You can shoot from the passenger seat. Throw a bag at your friend and they catch it.
- The pause menu can jump you to your friend. The city keeps going while you're in menus.
- The two devices connect directly. Some networks, school Wi-Fi especially, block that. If it won't connect, try home Wi-Fi or a phone hotspot.

Online play uses [PeerJS](https://peerjs.com) (MIT license, in `js/peerjs-LICENSE.txt`). If you change the game, raise `BUILD` in `js/net.js` so old and new versions don't mix.

## Chapters
The game is split into chapters, and buying a home starts the next one. Homes are paid for with the money in your safe, not the cash in your pocket.

| Chapter | Home | Price | Opens | Heist |
|---|---|---|---|---|
| 1. Fresh out | Crummy garage | free | The Flats | |
| 2. Dirty laundry | Trailer in the Yards | $3,500 | Northside Yards | Squeaky Clean Laundromat |
| 3. All that glitters | Southgate apartment | $12,000 | Southgate | Sterling & Sons |
| 4. Across the river | Lower East rowhouse | $35,000 | Lower East, Sundown Beach | |
| 5. The good life | Hill house | $90,000 | Founders Hill, Eastbank | |
| 6. The inner city | Inner city condo | $250,000 | Downtown | |

You can keep doing the heists from earlier chapters. Each place needs 15 minutes to restock.

The further you get, the nicer it is: The Flats is all rain, trash and cracked streets, and every area after it is cleaner, sunnier and more modern, with taller buildings, up to the glass towers downtown.

The streets curve and bend, with roundabouts, T-junctions and a few roads that wind through parks. Traffic follows them and slows down for the turns.

Every kind of building has 3 or 4 floor plans, homes included. Which ones you get depends on your save file, so every save has a different city inside. You can switch your home between its 4 layouts from the home menu.

There are 12 cars to buy, from a hatchback to a hypercar, 18 guns, 8 melee weapons, and a black market on the docks.

- **Gun mods:** suppressor, red dot, extended mag, grip and piercing rounds. Press Mods next to a gun you own at the gun shop.
- **Melee:** Hank's sells bats, knives, machetes and a sledgehammer that breaks doors in one hit. The gun shop has a stun baton and a katana.
- **Car upgrades:** drive your car onto either car lot and press E for engine, armor, tires, trunk space and paint. They stay with that car.

## Controls
| Key | What it does |
|---|---|
| WASD | Walk or drive |
| Mouse | Aim (the gun swings after it) |
| Click or Space | Shoot or hit |
| Tap F | Smash things open, grab the loot, or break free from a cop |
| F at a car | Get in or out |
| E | Use, buy, sell, stow bags |
| Shift | Run |
| Space in a car | Handbrake |
| 1 to 5, Q | Switch weapons. 1 is melee, press it again to swap |
| R | Reload |
| G | Drop a bag, or hold it to throw |
| T | Change where the GPS points |
| M or Esc | Map and pause. Click the map to set your GPS |
| Arrows or WASD in a menu | Look around. Enter picks, E leaves |

## The menus are places
Pick something up to look at it.

- **Loud & Clear** has every gun on the wall. The bars show damage, speed, aim, handling and rounds next to the gun you're holding, and mods show up on the gun itself.
- **Hank's** is a tool board. Buy something and only its painted outline is left.
- **The black market** is a case in the dark, and your mouse is the flashlight.
- **Buyers** put your loot out on the table, sorted by type.
- **The car lots** have a turntable and a speedometer, with a white mark for the car you drive now. Upgrades happen on the lift.
- **Gerald's board** has the floor plan of each job. What you find while casing it gets marked on there.
- **Home** has four rooms. The first one shows all six homes, and the lights in the next one come on as your safe fills up.
- **Pause** has places, you, keys and options. Click a place on the map to drive there, or anywhere else to drop a pin.

## Bags
Loot goes into bags you carry, two at most. Put them in a car trunk, then sell them. Go down holding a bag and it stays where you fell, so you can go back for it. Get busted and the cops take it.

Hold G to throw a bag. It clears fences and counters, bounces off walls, and can land right in an open trunk.

## Who buys what
Every buyer takes everything, but each one pays a different percent of what it's worth. Walk up and press E to see the list, then sell one type or all of it. The numbers are also painted on the ground at each spot.

| Buyer | Where | Electronics | Jewelry | Art | Contraband |
|---|---|---|---|---|---|
| Pawn shop | The Flats | 100% | 75% | 60% | 50% |
| Moth | Northside Yards | 80% | 65% | 50% | **150%** |
| Opal | Southgate | 60% | **150%** | 90% | 55% |
| Radio Ray | Lower East | **150%** | 70% | 55% | 85% |
| Mr. Finch | Founders Hill | 65% | 115% | **150%** | 50% |
| The Broker | Downtown | 120% | 125% | 125% | 130% |

Cash and bonds are always 100%. To change the numbers, edit `BUYERS` in `js/data.js`.

## The safe
Going down costs half the cash you're carrying, so use it. It's also where the money for your next home has to be. Every home has a safe. Cash and bags in it are yours even if you go down or get busted, and a better home fits more bags. It's the same safe wherever you live.

## Gerald and the crew
Buy your first home and Gerald turns up outside it. Talk to him to hire a crew of up to three: drivers, shooters, hackers and safecrackers. They wait outside whatever place you live in.

## The laundromat (chapter 2)
Squeaky Clean is a front for Tidewater's money. It's a one-person job, so there's no crew and nobody takes a cut.

1. **Case it.** Spot the two cameras and the guard inside, then go around back for the phone box, the back door, and the safe through the window.
2. **Get lock picks.** The black market on the docks sells them for $900. They also open any locked door without a sound: hold E instead of kicking it.
3. **Go in the back after closing.** They can't call the cops, so if a camera or guard catches you they call their own guys, who show up in waves. Cut the phone line first and nobody comes.
4. **Pick the safe.** Move the mouse up and down (or use W and S) to lift the pin until the split lines up with the line, then click. There are five pins. Miss and the last one drops, and it makes noise.
5. **Get paid.** The dryers are full of cash too. Bring it all to Gerald.

## The jewelry store (chapter 3)
Gerald's bigger job opens up when you live in Southgate, and this one you can bring a crew to.

1. **Case it.** Walk into Sterling & Sons with your gun away. Hold the mouse on each of the three cameras, the alarm box, a guard and the back door until the ring fills. Don't do it too long with somebody watching.
2. **Plan it.** Go back to Gerald and pick quiet (after closing, through the back) or loud (through the front, against the clock).
3. **Do it.** Stay out of the camera cones, or smash or shoot the cameras. Cutting the alarm box kills all of them. The vault needs a safecracker or a steady hand.
4. **Get paid.** Lose the cops and bring the bags to Gerald. He pays more than anyone, minus the crew's cut.

Drivers leave a van out back, shooters come in with you, hackers turn the cameras off for a while, and safecrackers open the vault. If it goes wrong you can go straight back in.

## Gangs and hideouts
Three gangs run the first three areas: Dogtooth in The Flats, Tidewater in Northside Yards and Nine Pins in Southgate. They stand around on street corners next to a stash. Hang around, pull a gun or touch the stash and they fight.

Each gang also has a hideout. Beat one of their street crews and you find the address, or just drive past it. Inside there's contraband, cash tables, a safe, a strongbox and a gun locker with ammo and a vest.

- The yellow ring over somebody's head means they're about to notice you. One hit from behind takes down anyone who hasn't.
- The back door is locked, but you can kick it in.
- **Fang** (Dogtooth) charges. Step aside and he hits the wall, and he's stunned.
- **Riptide** (Tidewater) lines up a harpoon with a laser, and calls for backup when he's hurt.
- **The Kingpin** (Nine Pins) rolls bowling balls that bounce off walls, and swings a giant pin up close.
- The first time you beat a boss you get his weapon. You can't buy those.
- Drop the boss and the whole gang leaves for 20 minutes, corners included. Then they're back with new stuff and a tougher boss.

## Security
Richer places hire better guards: shields that stop bullets from the front, sharpshooters with a laser, and fast ones with SMGs.

## Police
Cops try to arrest you first: they yell, tase and grab you. Tap F to break free. They only shoot if you shoot, hurt a cop, keep a gun pointed at one, or reach heat 4. Lose them, go down or get busted, and they forget you, your car and the place you robbed.

They drive along the streets, brake for corners, and send a second car around to cut you off. On foot they take different sides and watch the exits of a building. If you get out of sight they split up and search the way you were heading, so turn off after they lose sight of you.

You can drive through shop and house windows and doors, but it's loud and it sets off the alarm.

## Tweaking it
Homes, cars, guns, the black market, Gerald's lines, the crew, buyers, mods, prices and the radio lines are all in `js/data.js`. The heists are in `js/heist.js`, lock picking is in `js/locks.js`, chapter names are `CHAPTERS` in `js/data.js`, gangs and guards are in `js/foes.js`, and the hideouts and bosses are in `js/dens.js`. Floor plans are in `js/plans.js`, and how each area looks (sun, colors, building height) is at the top of `js/mood.js`. The streets are in `js/roads.js`: `WIND` is how curvy each area is, `ROUND` is which junctions are roundabouts, and `THRU` is which blocks have a road through them. How the cops drive and search is in `js/cops.js`. The menus are in `js/menus.js` and `menus.css`, and all the drawings in them (guns, tools, loot, faces, homes) are in `js/looks.js`. The recorded voice lines are in `voice/`. If you reword a line, the browser's own voice reads it until it is recorded again.
