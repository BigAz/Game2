# Redline

A gritty top-down open-world crime sandbox that runs in the browser. You just got out of prison with a pistol, a junk car and a crummy garage. Your homeboy Tino didn't. He's in a place called Redline, it isn't on any map, and nobody will tell you where it is. Rob small, sell it at the pawn shop, move up, and find him.

**Play it here:** https://bigaz.github.io/redline/

Three save files, plus one online game you share with friends, all kept in your browser.

## Playing online
Up to four people can play in the same city.

1. One person picks **Play with friends**, then **Host a game**, and gets a 4-letter room code.
2. Everybody else picks **Play with friends**, then **Join a game**, and types the code. There's no save file to pick. People can join or leave at any time, and the code stays the same.

- Online play is one save for all of you, separate from the single player files. You share the safe, homes, guns, tools, Gerald, the crew and the car. What you carry on you is your own, and so are your pocket cash and gun attachments.
- Whatever anybody puts in the safe belongs to everybody, and anybody can take it out. That's how you save up for a home together.
- You can own several cars, but only one is out at a time.
- Every device keeps a copy of the online save, so any of you can host next time. Your own cash, guns and bags are waiting for you when you come back.
- Each player has their own wanted level. You only share it if you were in on the crime: next to each other, in the building being robbed, or seen in the same car. Going down clears yours.
- Your own character, car and shooting run on your own device, so moving never waits on the internet, whether you host or join.
- Press F at a friend's car to ride along. You can shoot from the passenger seat. Throw a bag at a friend and they catch it.
- **Going down:** online you have 30 seconds before you're out. A friend can hold E next to you to get you back up, and you keep your cash and bags. Hold X to give up.
- **Heists:** if you're out during a heist or the breakout, you watch your friends until it's over. A and D switch who you're watching. If everybody goes down, the job fails.
- **The money truck can't blow up.** Shoot it or ram it as much as you want. It gets beat up and smokes, and then it stops.
- **Every money truck has two security cars,** one in front and one behind, and they're on the road from the start. Hit any of them or stay too close for too long and both cars come after you.
- **Who got what:** during a heist, a list on the right shows how much each of you has bagged and the total. The payday screen shows it again, along with anything you lost on the way.
- **The cops' clock:** on a heist, nobody comes before the countdown runs out, even if somebody in the street calls them.
- **Street events, races and the detective** are the same for everybody. You all share one folder, so if one of you pays her, her folder gets thinner for all of you.
- When somebody finds a clue, picks up a payphone, buys something or gets chased, everybody hears about it. The car radio plays the same thing for everybody at the same time.
- Everybody has their own color on the map. The pause menu can jump you to any friend. The city keeps going while you're in menus.
- Everybody connects straight to the host. If the host leaves, the game ends for everybody. Some networks, school Wi-Fi especially, block that. If it won't connect, try home Wi-Fi or a phone hotspot.

Online play uses [PeerJS](https://peerjs.com) (MIT license, in `js/peerjs-LICENSE.txt`). If you change the game, raise `BUILD` in `js/net.js` so old and new versions don't mix.

## Chapters
The game is split into chapters, and buying a home starts the next one. Homes are paid for with the money in your safe, not the cash in your pocket.

| Chapter | Home | Price | Opens | Heist |
|---|---|---|---|---|
| 1. Fresh out | Crummy garage | free | The Flats | |
| 2. Dirty laundry | Trailer in the Yards | $3,500 | Northside Yards | Dirty Money, the laundromat |
| 3. All that glitters | Southgate apartment | $18,000 | Southgate | The Sterling Star, the jewelry store |
| 4. Across the river | Lower East rowhouse | $60,000 | Lower East, Sundown Beach | The Money Truck |
| 5. The night train | Millbrook farmhouse | $130,000 | Millbrook | The Night Train |
| 6. The good life | Hill house | $230,000 | Founders Hill, Eastbank | The Crown, the museum |
| 7. Fresh ink | Paper Row loft | $380,000 | Paper Row | Fresh Ink, the print works |
| 8. House money | Suite on the Strip | $600,000 | The Strip | The House Always Wins, the casino |
| 9. Lights, camera | Silver Canyon bungalow | $900,000 | Silver Canyon | Take One, the movie studio |
| 10. Deep water | Harbor Point houseboat | $1,300,000 | Harbor Point | Going Down, the yacht |
| 11. Borrowed badges | Civic Center flat | $1,900,000 | Civic Center | Lost and Found, the police evidence building |
| 12. Final boarding | Skyport hangar | $2,700,000 | Skyport | Final Boarding, the airport |
| 13. The inner city | Inner city condo | $3,800,000 | Downtown | First Meridian, the bank |
| 14. Redline | Lighthouse | $6,000,000 | The Point | Breaking Tino out |

If you played before there were 14 chapters, your save still works. You keep your home and everything in it, and the new heists are waiting on Gerald's board.

You can keep doing the heists from earlier chapters. Online, homes from chapter 3 on cost more when there are more of you in the game (1.4 times for two players, 1.8 for three, 2.2 for four), and the heists pay more too.

The further you get, the nicer it is: The Flats is all rain, trash and cracked streets, and the areas after it get cleaner, sunnier and more modern. There are cornfields and a railroad in Millbrook, casinos on the Strip, palm trees and a movie studio in Silver Canyon, boats at Harbor Point, a runway at Skyport, and glass towers downtown.

The streets curve and bend, with roundabouts, T-junctions and a few roads that wind through parks. Traffic follows them and slows down for the turns.

The city is a big piece of land in the sea, with bays, lakes, small islands, a lighthouse on a point and a river that bends through the middle.

Every kind of building has 3 or 4 floor plans, homes included. Which ones you get depends on your save file, so every save has a different city inside. You can switch your home between its 4 layouts from the home menu.

There are 36 cars, 8 motorcycles and 38 guns to buy, 8 melee weapons, and a black market on the docks. The better your home, the better the stores:

| Gun store | Where | Opens with | New there |
|---|---|---|---|
| Loud & Clear | The Flats | Crummy garage | Pocket pistol, Pistol, Varmint rifle, Revolver, Sawed-off |
| Dockside Surplus | Northside Yards | Trailer in the Yards | Burst pistol, Nail gun, Machine pistol, Double barrel, Flare gun, SMG, Pump shotgun |
| Sonny’s Sporting Goods | Lower East | Lower East rowhouse | Twin pistols, Hand cannon, Crossbow, PDW, Carbine, Lever-action rifle, Rifle |
| Loud & Clear Uptown | Eastbank | Hill house | Auto shotgun, Marksman rifle, The Chopper, Bullpup rifle, Light machine gun |
| The Foundry | Paper Row | Paper Row loft | Slug gun, The Bouncer, Grenade launcher, The Dragon |
| The Prop House | Silver Canyon | Silver Canyon bungalow | Twin revolvers, Ray gun, Minigun |
| Shield Supply | Civic Center | Civic Center flat | Smart pistol, Riot gun, Battle rifle |
| Last Light Arms | The Point | Lighthouse | The Whisper, Rocket launcher, The Storm, Railgun |

| Car lot | Where | Opens with | New there |
|---|---|---|---|
| Used cars | The Flats | Crummy garage | Pip, Pico, Calder, Estate, Mule, Boxer van |
| Southgate Motors | Southgate | Southgate apartment | Checker, Sunday 64, Wayfarer, Brawler, Kaido, Ranger XL |
| Big Sky Trucks | Millbrook | Millbrook farmhouse | Dustdevil, Mule HD, Trailhead, Box truck, Big Betty |
| Apex Motors | Eastbank | Hill house | Vela, Stiletto, Regent, Riviera, Calder RS |
| Strip Exotics | The Strip | Suite on the Strip | Comet GT, Monarch GT, Vipera, Redline R1 |
| Pier Imports | Harbor Point | Harbor Point houseboat | Fjord R4, Kestrel, Hush, Nomad 6x6 |
| Hangar 9 Motors | Skyport | Skyport hangar | The Unmarked, Bulwark, Longtail |
| Meridian Motorcars | Downtown | Inner city condo | Sovereign, Eclipse, Zero |

Better gun stores also sell everything the cheaper ones do, and every gun store has ammo and mods for any gun you own.

- **Gun mods:** suppressor, red dot, extended mag, grip and piercing rounds. Pick a gun you own at any gun store.
- **Melee:** Hank's sells bats, knives, machetes and a sledgehammer that breaks doors in one hit. Sonny's has a stun baton and Loud & Clear Uptown has a katana.
- **Car upgrades:** drive your car onto any car lot and press E for engine, armor, tires, trunk space and paint. They stay with that car.

## Clothes and masks
Six clothes stores are around the city, and they show up as pink shirts on your map. There are 23 outfits, 11 hats and 14 masks to buy. You can see all of it on yourself, on foot, on your bike, in the cutscenes and on the wanted posters. Your closet is at home.

- **Masks:** with one on, nobody can describe you, and Detective Vance gets less on you. But a patrol stops you if you just walk around in it, and clerks put their hands up when you walk in. On a heist you put it on by yourself.
- **Changing clothes:** pick a spare outfit in your closet and it comes with you. When the cops lose sight of you, hold H to change. They're looking for somebody in the other clothes now, so you can walk right past them. Don't run, don't have your gun out, and don't get too close, or they recognize you.
- If you wore a mask the whole time, taking it off works too.
- Some clothes do something. Guards take longer to worry about a suit, a trench coat hides your gun, black clothes help at night, a track suit runs farther, and a safety vest means nobody cares what you break.
- Online, everybody buys their own and everybody sees it.

## Motorcycles
Eight of them, from a $390 moped to a $2.3 million Needle, the fastest thing in the city. They're on the car lots with everything else, people ride them in traffic, and you can steal those.

| Motorcycle | Where | Price |
|---|---|---|
| Buzz | Used cars, The Flats | $390 |
| Scrambler | Southgate Motors | $7,400 |
| Old Smoke | Big Sky Trucks, Millbrook | $23,000 |
| Ace 750 | Apex Motors, Eastbank | $43,000 |
| Wasp 900 | Strip Exotics | $215,000 |
| Static | Pier Imports, Harbor Point | $410,000 |
| Marshal | Hangar 9 Motors, Skyport | $660,000 |
| Needle | Meridian Motorcars, Downtown | $2,300,000 |

- They fit between cars, through alleys and anywhere you can walk.
- There's room for one bag and one friend on the back. You can both shoot.
- Hit something hard and you fly off. A bike helmet or a leather jacket makes that hurt a lot less.
- You can't ram doors, fences or trees with one, and it can't take much.
- Show up to a street race on a motorcycle and you race other motorcycles.

## The story
There are no story missions, and nothing ever tells you to go do one. The story comes to you while you play, and you can ignore all of it.

- **Payphones ring** when you walk or drive by. It's Tino. He has heard what you've been up to, and he tells you what he can about the place they're keeping him. He doesn't know where it is either.
- **Clues** turn up in things you're robbing anyway, like safes, laptops and gun lockers. They go up on the wall at home, with string between them. Some are about where Redline is, and some are about who set you up.
- **Redline isn't anywhere until the last mission.** Until then Tino won't even talk about where he is, because the guard listening would hang up on him. Once you have all twelve numbers, the red card, and the last home, the last job starts: he calls and tells you everything he's heard in there, and there's a door to find. The game never marks it on the map or says which building it's under, and it's in a different place in every save file. The wall at home crosses off the parts of town that don't fit.
- **You decide who did it**, and what happens to them. Let them go, scare them, make them work for you, kill them, or never deal with it. The city is different after each one.
- **Breaking Tino out is the last thing in the game.** The door needs a red card and twelve numbers, and each of the twelve big scores has one of them. Behind it is a whole prison: the front desk, the yard, the cells, and an old wing that everybody forgot about. It can be quiet or very loud, and it's the longest job in the game. You can keep playing after.
- **Your crew** rides along if you ask them outside your home. Each of them has things to say, and some of it matters.

The city keeps track of you too. The radio and the newspaper give you a name based on how you play, and it can change. Wanted posters go up with your face on them, people paint the roofs after a big score, and a store you keep robbing closes down. What you've stolen fills up your place.

All the words are in `js/story.js`.

### Cutscenes
Every chapter opens with a short one when you move into the new place, and there's one at the very end. Each one shows you a bit more of what's going on behind your back: who runs Redline, why Gerald helps you, and what Tino's up to in there. None of them give you a mission.

- Click, tap or press Space for the next line. Esc or the Skip button skips the whole thing.
- To watch one again, pause and open the You tab. Pick a chapter, or click one of your homes.
- Some of them change with what you've done: your nickname, your car, how many big scores you've finished, and what happened to Detective Vance.
- **Online,** everybody watches at the same time, down to the same line. The city holds still until it's over, and then you're right back where you were. If somebody's being chased, it waits for them (45 seconds at most), and it never starts in the middle of a heist or a race. Skipping takes everybody: the button shows how many of you want to. The opening waits for your first friend to join.
- **The talks are for everybody too.** Online, when one of you talks to Gerald about a job, or one of the big story talks comes up, all of you see and hear it at the same time. It goes on by itself after each line, or sooner if everybody presses Next. The menu after it is only for whoever started the talk.

The words and the scenes are in `js/cuts.js`, the drawing tools are in `js/cutart.js`, and `js/cutscene.js` plays them.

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
| Right click or C (hold) | Aim. The camera slides out ahead of you and your shots are tighter, but you can't see beside you, and you walk slower |
| Space in a car | Handbrake |
| 1 to 5, Q | Switch weapons. 1 is melee, press it again to swap |
| R | Reload |
| G | Drop a bag, or hold it to throw |
| H | Put your mask on or take it off. Hold it to change into your spare outfit |
| T | Change where the GPS points |
| X and Z in a car | Change the radio station |
| M or Esc | Map and pause. Click the map to set your GPS |
| Arrows or WASD in a menu | Look around. Enter picks, E leaves |

## On a phone or tablet
Open the same link on your phone and turn it sideways. The touch controls show up by themselves, and they go away if you use a keyboard. Small phones get their own layout, so every menu and button fits.

- **Left thumb:** walk. Push further to run. In a car, point where you want to go and the car turns that way.
- **Right thumb:** aim. Push all the way out to shoot. A quick tap shoots at whoever's closest.
- **The crosshair button:** tap it to aim farther ahead, tap it again to stop.
- **Buttons** only show up when they do something. The red one is for tapping (smash, grab, break free), the dark one is for using things. Hold it if it fills up.
- In a car there's **Brake** (keep holding it to back up) and **Drift**.
- **The mask button:** tap it to put your mask on or take it off, hold it to change clothes. It shows up once you own a mask or picked a spare outfit.
- Tap the small map to pause, and tap your gun to switch weapons.
- **Full screen:** Android does it when you press Play. On an iPhone, tap Share, then Add to Home Screen, and open it from there.

You can play online from a phone too, with friends on phones or computers.

## With a controller
Connect an Xbox, PlayStation or Switch Pro controller to your computer or phone and press any button on it. The words on the screen switch to your controller's buttons, and they switch back when you touch the keyboard, the mouse or the screen. The whole list is on the pause screen.

| Xbox | PlayStation | On foot | In a car or on a bike |
|---|---|---|---|
| Left stick | Left stick | Walk, click it to run | Steer |
| Right stick | Right stick | Aim, click it for fists or melee | Aim |
| RT | R2 | Shoot or hit | Gas |
| LT | L2 | Hold to aim farther ahead | Brake, then back up |
| A | Cross | Use, buy, sell, stow | Use |
| X | Square | Smash, get in, break free | Get out |
| B | Circle | Drop a bag, hold to throw | Handbrake |
| Y | Triangle | Next weapon | Next weapon |
| RB | R1 | Reload | Shoot |
| LB | L1 | Mask, hold to change clothes | Reload |
| D-pad | D-pad | Left smoke bomb, right flashbang, up crooked dispatcher, down fake plates | Left and right change the radio station |
| Menu | Options | Pause | Pause |
| View | Create | Next GPS place | Next GPS place |

In menus the left stick or the D-pad moves around, A picks, B goes back, LB and RB switch tabs, and X buys. On the map, the right stick moves it, LT and RT zoom, and X drops a pin in the middle. Vibration can be turned off in the options. Browsers don't let a controller turn the sound on, so click the screen once if it's quiet.

## The menus are places
Pick something up to look at it.

- **Gun stores** hang everything on the wall: what's new there, the rest, and what you own. The bars show damage, speed, aim, handling and rounds next to the gun you're holding, and mods show up on the gun itself.
- **Hank's** is a tool board. Buy something and only its painted outline is left.
- **The black market** is a case in the dark, and your mouse is the flashlight.
- **Buyers** put your loot out on the table, sorted by type.
- **The car lots** have a turntable and a speedometer, with a white mark for the car you drive now. Upgrades happen on the lift.
- **Gerald's board** has a poster for every big score, your crew, and the list of things to do before the night.
- **Home** has five rooms. The first one shows the homes around yours, and the lights in the next one come on as your safe fills up. The last one is the wall, with everything you've found about Tino on it.
- **Pause** has places, you, keys and options. Click a place on the map to drive there, or anywhere else to drop a pin. Scroll to zoom in on the map and drag it to look around. On a phone, pinch and drag. The arrow button brings you back to yourself.
- **The GPS turns off by itself** when you get to your pin or the place you picked. It stays on during a heist, for setups and when you follow a friend.
- **If something breaks**, the game skips the broken thing and keeps going, so the picture doesn't freeze. Pause, then Options shows a line you can copy that says what broke. If the browser drops the picture because it ran out of graphics memory, the game loads your save again by itself.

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
| Val | The Strip | 85% | 140% | 100% | 120% |
| The Purser | Harbor Point | 130% | 95% | 120% | 140% |
| The Broker | Downtown | 120% | 125% | 125% | 130% |

Cash and bonds are always 100%. To change the numbers, edit `BUYERS` in `js/data.js`. What happens when something breaks is in `js/oops.js` and `js/mend.js`.

## Things that happen in the street
Every couple of minutes something goes on near you. A white **!** on the small map shows where. Join in or drive past, it's never a mission.

- **Shootout.** Two gangs are fighting over a bag. Let them finish, or grab it and run.
- **Police chase.** It isn't about you. Ram the runner and the cops owe you one: next time they're after you, they let you go. Ram the cops and he pays you.
- **Money truck with a flat tire.** Three bags in the back and guards walking around it. Stay out of sight, or don't.
- **Cheap car.** It's stolen, so the cops look for it for a few minutes. After that it's yours.
- **Needs a driver.** Somebody just robbed a store and his ride left. Lose the cops and he splits it with you.
- **Cash in the street.** Grab it before everybody else does.

## Weather
Most of the time it's just rain or sun. Every few minutes something bigger rolls in, and everybody online gets the same thing.

- **Fog.** Cops can only see about half as far, and they give up sooner. So can you, so drive slow.
- **Storms.** Lightning can knock out the power on a block or two. The streetlights go dark, and so do the alarms, for about two minutes. The dark blocks show up on your map. People can still call the cops.
- **Snow.** It covers the ground, the roofs and the trees. Everybody leaves tracks, and every car slides, even the cops'.

Big weather stays away on heist nights.

## Getting famous
At first nobody cares who you are. Big jobs, better homes and a lot of noise change that. The pause menu shows how famous you are.

1. **People talk.** They look twice and whisper.
2. **Well known.** They stop and take pictures.
3. **Famous.** Fans ask for a picture with you. Some people call the cops for the reward: get out of their sight, pay them, or point a gun at them before the call ends.
4. **A legend.** People dress like you, and cars honk.

Fog and darkness make you harder to recognize. All the words are in `js/fame.js`.

## Just for fun
None of this is a mission, and it doesn't pay much.

- **Pool halls** (the 8-ball on your map). First to sink five. Play Earl, Nina or Slow Hand Sam for cash, or practice. Pull back and let go to shoot.
- **Arcade machines**, inside the pool halls: Getaway 88, Safe Cracker and Cash Snake. $2 a play. Beat the top score and the owner pays you.
- **Fishing** (the fish on your map). Walk to the end of a pier and press E. Hold to throw the line, press when the bobber goes under, then hold to reel. Let go for a second when the line turns red. There are 11 kinds of fish, and one of them is Old Gus.
- **Fight club** (the fist on your map), at night, once you have your second place. Six fighters, and the last one has a belt. Click to jab, right click to hook, hold S to block, Space to dodge. A dodge makes your next hit land harder.

**With friends:** pick "Wait for a friend" at a pool table or at the ring, and they walk up and press E. High scores show up on each other's arcade machines, and everybody hears about it when somebody catches something big.

## Stores that fight back
Some stores put in extra protection, and it changes every day. Tags next to the front door tell you what's inside. Green means you have something for it.

| Tag | What it does | What gets you past it |
| --- | --- | --- |
| Keypad door | Locks the back room | A code cracker, or point a gun at the clerk until they tell you the code |
| Steel door | Locks the back room, and you can't kick it in | A breaching charge, or a rocket |
| Cameras | Set off the alarm if they see you robbing the place | A signal jammer on the alarm box outside |
| Dye packs | Turn the money pink, so it's worth a lot less | Dye cleaner |
| Guard dog | Barks and bites | A steak. Loud noises scare it off for a bit |
| Big delivery | Everything in there is worth more | Nothing to get past |

The harder it is to get in, the more there is inside.

## The black market
There's one on the docks and four more vans around the city as it opens up. Almost everything works one time, and you can carry five of each. Prices go up as you move to better homes.

- **For stores:** lock picks, code crackers, breaching charges, signal jammers, steak, dye cleaner and glass cutters.
- **For getting away:** smoke bombs (6), flashbangs (7), a crooked dispatcher who sends the cops home (8), fake plates (9) and an adrenaline shot that keeps you on your feet once.
- **For heists:** a vault drill, an EMP kit, and masks and radios. Gerald asks what you want to bring.
- **Yours for good:** night vision.

If you had black market gear from before, you get five of each thing you owned.

## Cops and small stuff
Hit a trash can, a light post, a bench or a parking meter in front of a patrol car and you only get a warning.

## Street races
From chapter 2 on, Juno holds a race meet every night. The flag on your map shows where. Drive up and press E.

- **Small money** or **big money**: four cars, and the first one back takes everything.
- Every car in a race runs the same: same top speed, same pickup, same turning. A Rust Bucket has the same shot as a race car, so the best driver wins. Online, a friend in a slow car gets matched to the fastest car in the race. It goes back to normal after.
- **Your car or theirs**: one on one. You need two cars before anybody lets you do this.
- Win five and Juno races you for her own car, which you can't buy.

The route is a loop through real streets, and it's a different one every time. Follow the arrows on the road. Online, friends parked near the line in a car are in the race too.

## Detective Vance
Other cops forget you. She doesn't. After your first big score she starts a folder on you, and every big job makes it thicker. The pause menu shows how much she has.

- She turns up at places you robbed, parks outside your home, and follows you to get your plate. Once she has it, patrols know that car. Paint it or use another one.
- At 100% every cop in the city comes for you.
- You can **lose her**, **pay her** (it costs more every time), **take the folder** out of her car while she's looking away, or **make a deal** with her from chapter 5 on. You can also kill her, but the cops never get over it.
- She stays home on heist nights.

## Side jobs
From chapter 2 on, buyers have work for you. Look for the yellow marker over their heads and press E. You never have to take any of it.

- **Get something out of somebody's pocket**, without him noticing.
- **Bring back a car.** It's a color nobody else drives. The less you wreck it, the more you get.
- **Take back a crate** from the people standing around it.
- **Break into a place** and get one certain thing.
- **Sell them a few pieces** of one kind of loot.

There are 32 of them, 4 for each buyer. Every favor makes that buyer pay 5% more for everything, up to 15%, and the third one pays double.

## Big deliveries
Every few minutes some place in town gets a lot more in than usual. It shows up on your map, and everything in there is worth double for 4 minutes.

Places you've robbed need 7 minutes to restock, so hit different ones.

## The safe
Going down costs half the cash you're carrying, so use it. It's also where the money for your next home has to be. Every home has a safe. Cash and bags in it are yours even if you go down or get busted, and a better home fits more bags. It's the same safe wherever you live.

## Gerald and the crew
Buy your first home and Gerald turns up outside it. Talk to him to hire a crew of up to three: drivers, shooters, hackers and safecrackers. They wait outside whatever place you live in.

## The big scores
Every home after the garage comes with one big heist. They're all up on Gerald's board, with what they pay and a prize you can't buy anywhere. Each one pays for a good part of the next home.

| Chapter | Score | Worth about | Prize |
|---|---|---|---|
| 2 | Dirty Money, the laundromat | $10,500 | The laundry van, holds 8 bags |
| 3 | The Sterling Star, the jewelry store | $36,000 | A solid gold pistol |
| 4 | The Money Truck | $80,000 | The armored truck |
| 5 | The Night Train | $130,000 | The Iron Horse, a pickup made of train parts |
| 6 | The Crown, the museum | $215,000 | You wear the crown |
| 7 | Fresh Ink, the print works | $330,000 | Your own press. It puts money in your safe while you play |
| 8 | The House Always Wins, the casino | $500,000 | The High Roller, a red limo |
| 9 | Take One, the movie studio | $700,000 | The stunt car |
| 10 | Going Down, the yacht | $1,000,000 | The captain's card. Every buyer pays 10% more |
| 11 | Lost and Found, the evidence building | $1,400,000 | A real badge. Cops lose you faster |
| 12 | Final Boarding, the airport | $2,000,000 | The Runway GT |
| 13 | First Meridian, the bank | $4,000,000 | A gold Redline R1 |

1. **Get ready.** Each score has 3 or 4 setups on Gerald's list. The ones marked Must do have to be done, the extras make the night easier. Do them in any order, press Go to put one on your GPS.
   - **Look around:** walk in with your gun away, point at the cameras, the alarm box and a guard, and hold still. Every one you spot gets a photo.
   - **Get gear:** buy it on the black market, or take it from the gang sitting on a crate of it.
   - **Steal a ride:** find it, take it, lose the cops, drive it to Gerald.
   - **Pick a pocket:** get right behind them and hold E. Let go when they say "Hm?", they're about to turn around.
   - **Follow the truck:** not too close, not too far.
   - **Cut the lines:** break every box before somebody fixes the first one.
2. **Do it tonight.** Talk to Gerald and the night starts. You're in the van, it's 11 pm, and Gerald's in your ear.
3. **Get paid.** Lose whoever is chasing you and hand the money to Gerald. It goes straight in your safe, minus the crew's cut. You get bonuses for doing it quietly, fast, unhurt, or with every setup done, and up to 3 stars.

### What the night is like
- **They're long.** Every score has several parts and several floors, like the basement of the museum, the vault under the casino, or the inside of the train. The first ones take a few minutes and the later ones take a lot longer.
- **Something goes wrong halfway**, and it isn't always the same thing.
- **There's a lot to do at once,** like three computers, four alarm boxes or two engines, so split up if you're with friends.
- **The chute.** On the floors with money there's a chute with a green arrow. Send your bags down and Gerald has them, so you can fill up again.
- **Acting normal.** In some places they think you belong there. Keep your gun away and don't run.
- **No saves.** If everybody goes down, the job's off and you start it over from the beginning. That goes for the prison too.
- **The bags belong to the job.** When a heist fails, gets called off or gets paid, every bag from it is gone: in your hands, in the trunks and on the ground. If a friend still has bags, wait for them before you hand the money in.
- **Getting away.** The cops chase you when you come out. Hide from the helicopter under a roof, like a gas station. There's a clean car parked across town: switch when nobody's looking and they lose you. You can pull up next to it and hold E, or get out and get in. The bags move over with you, and its trunk fits 12.

### The flower shop
Rose's Flower Shop is a real store in Southgate, right behind Sterling & Sons. On a normal day it's open, with flowers, a register and a safe in the back. On the night of The Sterling Star it's closed and it's your way in: break in, turn off the alarm box in the back office, find the three flower boxes with the drill in them, and drill through the brick wall both stores share. When you're through, the wall is really open and you walk into the back of the jewelry store. It gets fixed after the job.

### The police on a heist
Nobody comes until somebody sets off the alarm. Then everybody gets the same countdown. When it runs out they come in through the doors of whatever floor you're on, a few at a time, and more of them the longer you stay. They're waiting outside when you leave. The laundromat can't call the cops, so its own people come instead, and so do the prison's.

If it goes wrong, everything you set up still counts. Talk to Gerald and go again. Each place needs 15 minutes to restock before you can hit it twice.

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

## Sound

- **Guns** are real guns, recorded at a range: a Walther 9mm, a Colt .45, a Smith & Wesson .38, an AK-47, an AR-15, a Winchester 12 gauge and more. Reloads, pumps, bolts and levers are real too, and a shot a few streets away sounds like one.
- **Engines** change gears and get louder as you push them. There are six kinds, from a small four-cylinder to a truck and an electric car, and you hear other cars drive past.
- **Where you are matters.** Things far away or behind a wall sound muffled, rooms echo, and your steps change on wood, tile, carpet, grass, sand and metal.
- **The city** has rain, thunder, wind, waves by the water, crickets at night, birds, dogs and crowds.

- **Lightning** lights up the whole city, and the thunder comes a moment later. The closer it hits, the sooner you hear it. You can turn the flashes off in the pause menu.

**The car radio** has six stations. X and Z switch between them, and your friends hear the same song at the same spot.

| Station | What's on |
|---|---|
| 88.1 Redeye | Late Lou, the news, and talk about what you did |
| 92.3 The Block | Hip hop |
| 96.9 Night Drive | 80s synth |
| 101.7 Smoke | Jazz |
| 106.5 Full Blast | Rock |
| 107.9 Mixtape | Your own songs |

**Your own songs:** pause, open Options, and press Add songs. Pick mp3s off your computer or phone and they play on 107.9. They stay in your browser. They don't get uploaded, and your friends don't hear them, but friends can add their own.

To add a song for everybody, put an mp3 that's free to use in `music/` and add its file name, its title and how many seconds it lasts to `STATIONS` at the top of `js/radio.js`. The 16 songs that are in there are free to use (CC0). They come from [FreePD](https://freepd.com), except "Fire Place" by HoliznaCC0.

The guns come from the Free Firearm Sound Library by Ben Jaszczak (CC0). The rain is "Calming Rain" by liecio and the thunder is "Thunder Clap", both from Pixabay. The breaking glass is by kave_msri, also from Pixabay. The rest comes from Kenney, OpenGameArt and SFX Kit by Wyzowl, all CC0. They're packed into `js/sfx.js`, and `js/audio.js` decides what you hear.

**Voices:** everybody who talks is recorded with [ElevenLabs](https://elevenlabs.io).

## Tweaking it
Homes, cars, guns, stores, the black market, Gerald's lines, the crew, buyers, mods, prices and the radio lines are all in `js/data.js`. The store protections and one-time items are in `js/dark.js`. The heists are in `js/scores.js` (what each one is and pays), `js/setups.js` (getting ready), `js/nights2.js` (each night, step by step), `js/prison.js` (the last one), `js/floors.js` (the extra floors), `js/ops.js` and `js/night.js` (how a night works: checkpoints, police, getaways), `js/payday.js` (the front page) and `js/heist.js` (what they share), lock picking is in `js/locks.js`, side jobs and deliveries are in `js/work.js`, street events are in `js/street.js`, touch controls in `js/touch.js`, races in `js/race.js`, Detective Vance in `js/hunter.js`, the radio stations in `js/radio.js` and lightning in `js/sky.js`, how much richer each area's loot gets is `WORTH` in `js/data.js`, chapter names are `CHAPTERS` in `js/data.js`, gangs and guards are in `js/foes.js`, and the hideouts and bosses are in `js/dens.js`. Floor plans are in `js/plans.js`, and how each area looks (sun, colors, building height) is at the top of `js/mood.js`. The city itself is the grid of letters at the top of `js/map.js`, one letter for each block, and the railroad and the planes are in `js/land.js`. The streets are in `js/roads.js`: `WIND` is how curvy each area is, `ROUND` is which junctions are roundabouts, and `THRU` is which blocks have a road through them. How the cops drive and search is in `js/cops.js`. The menus are in `js/menus.js` and `menus.css`, and all the drawings in them (guns, tools, loot, faces, homes) are in `js/looks.js`. The recorded voice lines are in `voice/`. If you reword a line, the browser's own voice reads it until it is recorded again.

The shape of the land is in `js/map.js`: every `~` in `CITY` is sea, and `SWAY` and `LIFT` bend the whole city. The small islands and lakes are `ISLETS` and `LAKES` in `js/roads.js`.
