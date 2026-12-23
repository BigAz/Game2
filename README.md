# Redline

A gritty top-down open-world crime sandbox that runs in the browser. You just got out of prison with a pistol, a junk car and a crummy garage. Rob small, sell it at the pawn shop, move up, and work your way to the inner city, where your homeboy Tino is locked up.

**Play it here:** https://bigaz.github.io/Game2/

Three save files, kept in your browser.

## Playing online
1. One person picks **Play with a friend**, then **Host a game**, and gets a 4-letter room code. You can also get a code from the pause menu.
2. The other person picks **Play with a friend**, then **Join a game**, and types the code.

- You share one city: same traffic, police, people and broken stuff. Each of you keeps your own money, guns, cars, home and save file.
- Your own character, car and shooting run on your own device, so moving never waits on the internet, whether you host or join.
- Press F at your friend's car to ride along. You can shoot from the passenger seat. Drop a bag with G to hand it over.
- Whoever has the better home opens those areas for both of you while you play.
- The pause menu can jump you to your friend. The city keeps going while you're in menus.
- The two devices connect directly. Some networks, school Wi-Fi especially, block that. If it won't connect, try home Wi-Fi or a phone hotspot.

Online play uses [PeerJS](https://peerjs.com) (MIT license, in `js/peerjs-LICENSE.txt`). If you change the game, raise `BUILD` in `js/net.js` so old and new versions don't mix.

## Moving up
| Home | Price | Opens |
|---|---|---|
| Crummy garage | free | The Flats |
| Trailer in the Yards | $3,500 | Northside Yards |
| Southgate apartment | $12,000 | Southgate |
| Lower East rowhouse | $35,000 | Lower East, Sundown Beach |
| Hill house | $90,000 | Founders Hill, Eastbank |
| Inner city condo | $250,000 | Downtown |

There are 12 cars to buy, from a hatchback to a hypercar, 11 guns, and a black market on the docks with heist supplies. The heists themselves aren't in yet.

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
| 1 to 5, Q | Switch guns |
| R | Reload |
| G | Drop a bag |
| T | Change where the GPS points |
| M or Esc | Map and pause |

## Bags
Loot goes into bags you carry, two at most. Put them in a car trunk, then sell them at the pawn shop. If you go down holding a bag, it's gone.

## Gerald and the crew
Buy your first home and Gerald turns up outside it. Talk to him to hire a crew of up to three: drivers, shooters, hackers and safecrackers. They wait outside whatever place you live in. The heists they're for aren't in yet.

## Police
Cops try to arrest you first: they yell, tase and grab you. Tap F to break free. They only shoot if you shoot, hurt a cop, keep a gun pointed at one, or reach heat 4. Lose them, go down or get busted, and they forget you, your car and the place you robbed.

You can drive through shop and house windows and doors, but it's loud and it sets off the alarm.

## Tweaking it
Homes, cars, guns, the black market, Gerald's lines, the crew, prices and the radio lines are all in `js/data.js`. The recorded voice lines are in `voice/`. If you reword a line, the browser's own voice reads it until it is recorded again.
