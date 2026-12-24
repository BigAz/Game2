// REDLINE - the story. Nobody makes you follow it. It finds you while you do other things.
// All the words are in here: Tino's calls, the clues, what your crew talks about in the car, the names people give you.
// Rule for this file: nobody ever says where Tino is, and until the last mission he doesn't even talk about it. Not him, not Gerald, not Lou. The hiding place is different in every save, and it isn't
// anywhere in the city until the last mission starts (redOpen in tale.js).
'use strict';
const NEWTALE = () => ({ calls: {}, clues: {}, rep: { quiet: 0, loud: 0, crash: 0, fists: 0, slip: 0, lives: 0 }, had: {}, rob: {}, shut: {}, talk: {}, nick: '', nickT: 0, missed: 0, solved: 0, end: '', endT: 0, door: 0, out: 0 });

/* ---------- where he could be ---------- */
const DIST = ['The Flats', 'Northside Yards', 'Southgate', 'Lower East', 'Founders Hill', 'Eastbank', 'Downtown'];
const WESTSIDE = ['The Flats', 'Northside Yards', 'Southgate'], SEASIDE = ['Northside Yards', 'Southgate', 'Lower East', 'Eastbank'];
const HEAR = { // what comes down the vent over Tino's bed
  'The Flats': 'There’s a guy who yells at his car every morning. Same guy, same car. It never starts. And I can smell a pawn shop. Do pawn shops smell? This one does.',
  'Northside Yards': 'Forklifts. Beeping, all night long. And trucks backing up, and somebody yelling, whoa, whoa, whoa. Then a crunch.',
  'Southgate': 'Neighbors. Everybody’s got neighbors, and everybody hates them. I know so much about a lady named Denise now.',
  'Lower East': 'Kids playing basketball. They’re terrible. I’ve been keeping score for two weeks and nobody’s made one yet.',
  'Founders Hill': 'Lawnmowers. Like, three at once. And birds. Rich people birds. They sound better than normal birds.',
  'Eastbank': 'Boat engines, and somebody’s fancy party. Glasses clinking and people laughing at things that aren’t funny.',
  'Downtown': 'High heels. Hundreds of them. Eight in the morning, then again at five. Nobody walks like that anywhere else.',
};

/* ---------- Tino's calls ---------- */
// hm = the home you need before he calls about it. clue = goes on your wall. need = another call that has to come first. go = not until the last mission
const CALLS = [
  { id: 'first', hm: 0, clue: 'line', l: ['Yo. You picked up! Don’t say my name. Okay, say it once. It’s good to hear you.', 'They moved me the night before you got out. Bag on my head, an hour in a van. I swear we turned left nine times.', 'They call this place Redline. There’s a red line painted on the floor, and you don’t cross it. Ever.', 'Nobody will tell me where I am. I asked a guard and he laughed for like a minute. Anyway. Don’t worry about me. Go get rich.'] },
  { id: 'night', hm: 0, need: 'first', l: ['You want to know how I’m calling you? There’s a guard here who can’t play cards. He owes me forty minutes of phone.', 'You ever think about that night? We were quiet. We were so quiet. And they were already inside, sitting there with the lights off.', 'Somebody told them. I’m not saying go find out who. I’m just saying, somebody told them.'] },
  { id: 'rule', hm: 1, need: 'first', l: ['You’re going to ask me where I am. Don’t. The guard lets me talk, but he listens. If I start guessing out loud, he hangs up. He already did it once.', 'So I’m keeping a list in my head. Everything I hear, everything I smell. When you’re ready to come get me, I mean really ready, I’ll tell you all of it at once.', 'Until then, we don’t talk about it. Deal? Deal. Tell me about outside instead.'] },
  { id: 'beds', hm: 2, need: 'rule', l: ['You know what’s weird? Nobody in here ever saw a judge. One guy’s here because he owed somebody money. One guy’s here by accident. We think.', 'There’s a company that runs this place. They get paid for every bed that’s full. So they really like it when the beds are full.'] },
  { id: 'keypad', hm: 3, need: 'rule', l: ['There’s a keypad on the way in here. I heard it beep when they brought me in. Twelve numbers.', 'One guard says nobody knows all twelve. Twelve rich places pay for this prison, and each one keeps one number. How paranoid is that?'] },
  { id: 'who', hm: 4, need: 'night', l: ['Four people knew about our job. You, me, the guy who sold us the van. And I might’ve told somebody else. Let me think about it.', 'I talk too much. You know that. Everybody knows that.'] },
  { id: 'list', hm: 6, need: 'keypad', l: ['My list’s getting good. No, I’m not telling you. Have you got all twelve numbers yet? Then you’re not ready.', 'I’ll say this much. There’s a guy down the hall who sings in his sleep. That’s not on the list. That’s just my life now.'] },
  { id: 'radio', hm: 8, need: 'who', l: ['I remembered something. I used to call in to that radio show. Every night, almost. He’d keep me on the line for an hour. He was nice to me.', 'It’s probably nothing. Forget it.'] },
  { id: 'dot', hm: 13, go: 1, need: 'where', l: ['There’s a map on the wall in the office here. I walked by it today. This place is on it. No name, just a red dot.', 'They pulled me away before I could read the streets. I was this close. I could’ve read you the street!'] },
  { id: 'moving', hm: 11, need: 'list', l: ['They’re moving people again. Not me yet. I’m not scared. I’m just saying, if you’ve got anything going on this week, maybe don’t.'] },
  // the last mission: everything he's been keeping to himself, all at once
  { id: 'where', hm: 12, go: 1, clue: ['boats', 'hear'], l: d => ['Gerald got word to me. You’ve got everything? All twelve? Okay. The guard’s asleep. Here’s my whole list.', ...(SEASIDE.includes(d) ? ['I figured something out. At night, when the pipes stop, I can hear boats. Big ones, with the horns.', 'So I’m near the docks, or the beach. That’s something, right? That’s something.'] : ['I’ve been listening for boats. I grew up by the docks, I’d know one anywhere. Nothing. Not one horn.', 'So I’m not near the docks, and I’m not near the beach. That’s something, right? That’s something.']), 'And radios don’t work down here. The guards complain about it all day. You walk in with a radio, and it just dies.', 'Okay, new one. There’s a vent over my bed. If I stand on the sink, I can hear the street.', HEAR[d], 'You know this city better than I do. Does that sound like anywhere to you?', 'That’s the list. Come get me.'] },
];
// He hears what you've been up to. Each of these happens once
const REACT = [
  { id: 'r-laundry', if: () => didOf('laundry').n, l: ['Some guy in here kept his money in a laundromat. He’s very upset today. I laughed so hard they took my pillow. Worth it.'] },
  { id: 'r-jewel', if: () => didOf('jewel').n, l: ['The Sterling Star. It’s all over the news. That was you, right? Don’t say anything. Just cough. I knew it!'] },
  { id: 'r-convoy', if: () => didOf('convoy').n, l: ['You stole a whole truck? I told everybody in here I know you. Now I get extra pudding.'] },
  { id: 'r-museum', if: () => didOf('museum').n, l: ['Did you take the king’s hat? Do you wear it? Please tell me you wear it.'] },
  { id: 'r-bank', if: () => didOf('bank').n, l: ['First Meridian. You robbed First Meridian without me. I’m so proud of you, and I’m never going to forgive you.'] },
  { id: 'r-train', if: () => didOf('train').n, l: ['You got on a moving train? On purpose? I used to be scared of escalators with you. What happened to us?'] },
  { id: 'r-printer', if: () => didOf('printer').n, l: ['You made your own money. You actually made it. Hey, can you make one with my face on it? Just one. For me.'] },
  { id: 'r-casino', if: () => didOf('casino').n, l: ['The guard who can’t play cards cried today. He had money at the Lucky Nine. I told him, the house always wins. Then I laughed for an hour.'] },
  { id: 'r-movie', if: () => didOf('movie').n, l: ['They showed us the movie in here. That’s you! In the mask! I yelled, that’s my friend, and I got two days of loaf for it. Worth it.'] },
  { id: 'r-yacht', if: () => didOf('yacht').n, l: ['Somebody in here used to work on that boat. He says it had a piano. You sank a piano, man.'] },
  { id: 'r-evidence', if: () => didOf('evidence').n, l: ['You robbed the police. The police. I don’t have a joke. I just wanted to say it out loud. You robbed the police.'] },
  { id: 'r-airport', if: () => didOf('airport').n, l: ['You jumped out of a plane. You wouldn’t even jump in the pool when we were kids. I’m proud of you. I’m so mad I missed it.'] },
  { id: 'r-gang', if: () => Object.values(st.dens || {}).some(d => d.n), l: ['Word is you walked into a gang’s house and walked back out. Some of those guys have cousins in here. I’m eating alone for a while.'] },
  { id: 'r-died', if: () => tale().rep.lives >= 12, l: ['I heard you went down again. You’ve got to duck, man. It’s a whole thing. You get low, and the bullet goes over.'] },
  { id: 'r-nick', if: () => tale().nick, l: ['They’ve got a name for you now. Everybody in here is saying it. I told them I came up with it. I didn’t. I just want something.'] },
  { id: 'r-rich', if: () => st.stash.cash > 80000, l: ['How much have you got now? No, don’t tell me, the guard’s listening. Is it a lot?'] },
  { id: 'r-missed', if: () => tale().missed >= 3, l: ['Oh, now you pick up. I called four times. I’m not mad. I had nothing else to do. Literally nothing.'] },
  { id: 'r-go', if: () => tale().end === 'go', l: ['You let him walk? Yeah. I think I would have too. Some nights he was the only person who picked up the phone.'] },
  { id: 'r-scare', if: () => tale().end === 'scare', l: ['I heard the radio today. That’s not Lou. What did you do? No, don’t tell me. Did he cry? A little? Good.'] },
  { id: 'r-work', if: () => tale().end === 'work', l: ['So he works for us now. That’s cold. That’s really smart, and really cold.'] },
  { id: 'r-kill', if: () => tale().end === 'kill', l: ['They play the radio in here. There was nothing on it all day. That was you. Okay. I’m not going to say anything. Just give me a minute.'] },
];
const IDLE = ['Nothing’s going on. I just wanted to hear a car go by.', 'Describe what you’re looking at. You never describe anything. Fine. I’ll pretend it’s a beach.', 'They served something called loaf today. I asked, loaf of what? They said, just loaf.', 'My roommate in here snores like a truck. I named him Truck. He thinks it’s a compliment.', 'When I get out, first thing, I want a burger from Dot’s. Then I want to sit outside for like a week.'];

/* ---------- the clues ---------- */
// th: who = who set you up, where = where Redline is. from = the kinds of things it hides in (see LOOT in map.js). hm = the home you need
const CLUES = {
  news: { th: 'who', hm: 0, n: 'An old newspaper page', t: '“Two caught in warehouse job.” The police were already inside when you got there. They were waiting for you.' },
  list: { th: 'who', hm: 1, n: 'A price list', t: 'Names, and a price next to each one. Yours is third. $5,000. Tino’s is fourth. Somebody got paid for you.' },
  phone: { th: 'who', hm: 3, n: 'A phone bill', t: 'Eleven calls to the police tip line. All of them came after midnight, from the same desk.' },
  tape: { th: 'who', hm: 5, n: 'A cassette tape', t: 'The tip line, four years ago. Somebody is whispering your job into it. Behind the voice, a chair squeaks.', say: 'Two of them. Two o’clock, at the warehouse. The loud one’s called Tino.' },
  photo: { th: 'who', hm: 7, n: 'A photo', t: 'A table at Dot’s Diner, the night before the job. Tino’s laughing. In the corner there’s a hand with five fingers, holding a coffee mug. All you can read is ON A.' },
  check: { th: 'who', hm: 9, n: 'A check', t: 'From the company that runs Redline. “For the electric bill. Thank you for listening.” They pay it every month.' },
  line: { th: 'where', hm: 0, n: 'What Tino said', t: () => redOpen() ? 'There’s a red line painted on the floor in there. If Redline has a front door, the line might come out of it.' : 'They call the place Redline. There’s a red line painted on the floor, and nobody’s allowed to cross it.' },
  boats: { th: 'where', hm: 1, n: 'What Tino hears', t: d => SEASIDE.includes(d) ? 'Big boats, at night. So it’s near the docks or the beach.' : 'No boats at all. So it’s not near the docks or the beach.' },
  slip: { th: 'where', hm: 2, n: 'A delivery slip', t: d => 'Forty mattresses. No name and no address. Just a stamp: “' + (WESTSIDE.includes(d) ? 'West' : 'East') + ' side of the river only.”' },
  plans: { th: 'where', hm: 2, n: 'Half a blueprint', t: 'It’s all underground, below a normal building. A note says the roof blocks every radio near it.' },
  hear: { th: 'where', hm: 3, n: 'What Tino hears, part two', t: d => '“' + HEAR[d] + '”' },
  bill: { th: 'where', hm: 5, n: 'A power bill', t: d => 'One building ' + (d === 'Downtown' ? 'downtown' : d === 'Founders Hill' ? 'on Founders Hill' : d === 'Lower East' || d === 'Northside Yards' ? 'in the ' + d : 'in ' + d) + ' uses more power than a hospital. The address is blacked out.' },
  code: { th: 'where', hm: 1, n: 'A door code', t: () => 'Twelve places pay for Redline, and each one keeps one number. You have ' + digitN() + ' of 12: ' + codeText() + '. ' + (digitN() < 12 ? 'The rest are in the big scores.' : 'That’s all of them.') },
  card: { th: 'where', hm: 12, n: 'A red keycard', t: 'No name on it. It has to open something.' },
};
const LATER = ['boats', 'slip', 'plans', 'hear', 'bill']; // anything about where he is stays out of the game until the last mission, because until then he isn't anywhere
const WHOS = ['news', 'list', 'phone', 'tape', 'photo', 'check'], WHERES = ['line', 'boats', 'slip', 'plans', 'hear', 'bill'], FOUND = [['news', 'list', 'phone', 'tape', 'photo', 'check'], ['slip', 'plans', 'bill']];
const HIDES = { S: .55, X: .6, A: .5, stash: .45, l: .34, j: .26, U: .6, m: .12, R: .1, T: .1, P: .2 }; // how likely each thing is to have one in it

/* ---------- who could it be ---------- */
// out = the clue that rules them out, and why
const SUSPECT = {
  dee: { n: 'Dee', why: 'Can’t keep a secret. Not one.', out: 'tape', no: 'The voice on the tape is a whisper. Dee has never whispered.', deny: 'Me? I can’t even keep a surprise party secret! You think I could whisper for a whole phone call?' },
  walt: { n: 'Old Walt', why: 'Knows everybody’s business.', out: 'phone', no: 'Every call came after midnight. Walt’s asleep by nine.', deny: 'After midnight? I’m asleep by nine. Ask anybody. Ask my pills.' },
  gerald: { n: 'Gerald', why: 'He found you awful fast.', out: 'photo', no: 'Five fingers on that hand. Gerald has four on his.', deny: 'Me. I’ve been standing outside your house in the rain for you. Go look at that wall again.' },
  marcy: { n: 'Marcy', why: 'Has never been caught. Not once.', out: 'check', no: 'Nobody pays Marcy’s electric bill. She lives in a car half the time.', deny: 'If I’d sold you out, you would never have known there was anything to find out.' },
  lou: { n: 'Late Lou', why: 'Every night, somebody calls him.', yes: 1 },
};
const ITSLOU = 'It was Lou. The voice in your car, the whole time.';

/* ---------- the talk ---------- */
const LOU_ENDS = {
  meet: ['We’re in the middle of a song. Give me a second. Oh. It’s you.', 'I wondered which night it would be. Every time that door made a noise, for four years.', 'They were going to shut the station down. Then a company said they’d pay the light bill. All I had to do was listen, and write down names.', 'Tino called every night. He told me about your job like it was a birthday party. And I wrote it down.', 'I’m not going to say I’m sorry, because then you’d have to decide if you believe me. So. What happens now?'],
  again: ['You came back. I’m still here. I didn’t run. That’s got to count for something.'],
  go: { b: 'Let him go', t: 'Turn around and leave. He keeps his show.', l: ['You’re just going to... okay. Wait. Take this. They gave me a key, a red one. I never used it. I don’t know where the door is. I swear I don’t.'] },
  scare: { b: 'Scare him', t: 'He’s out of town by morning. His savings aren’t.', l: ['Okay! Okay. I’m gone. There’s money behind the gold record, take it. And the red key, take that too. I never want to see that color again!'] },
  work: { b: 'Make him work for you', t: 'He stays on the air, and he lies to the cops for you.', l: ['So I keep talking, and you tell me what to say. Honestly, that’s the best job offer I’ve ever had. Here. You’ll want this red key.'] },
  kill: { b: 'Kill him', t: 'No more Late Lou. You can’t take this one back.', l: ['Can I finish the song? No. Okay. The red key’s in the desk. I’m sorry about your friend.'] },
};
const LOU_AFTER = { go: 'Back again? You want a coffee? I’ve only got the one mug.', work: 'What do you want me to tell them tonight, boss?' }, KEVIN_HI = 'Hello. I’m Kevin. Are you a listener? Nobody is ever a listener.';

/* ---------- the radio ---------- */
const LOU_SLIPS = [ // he gives himself away a little at a time
  'I’ve had this chair eleven years. It squeaks every time I lean back. Hear that? That’s company.', 'This part of the night is brought to you by nobody. The lights stay on anyway. I’ve stopped asking.', 'I drink my coffee out of the same mug every night. It says ON AIR. I had two. I left the other one at Dot’s, and I’m not going back for it.',
  'Be careful what you tell me, callers. I’ve got a good memory and a terrible phone bill.', 'Some nights I think about the people who used to call. One guy called every single night. Then he just stopped.', 'You ever do one bad thing, and then do a good show every night for four years to make up for it? No? Just me? Traffic’s next.'];
const LOU_GO = ['This one goes out to somebody who walked out of a room. You know who you are. Thank you.', 'New rule on this show. Whatever you tell me stays here. I’m four years late on that one.', 'I stopped taking somebody’s money this week. So if the lights go out in the middle of a joke, that’s why.'];
const LOU_WORK = ['I’m hearing he’s on foot, near the beach. Wearing a hat. A big hat. You can’t miss it.', 'If any officers are listening, he went north. Or whichever way you’re not looking. That way.', 'We’ve got a caller who saw the whole thing. The caller says it was a horse. I’m just passing it on.', 'Traffic update for the police. All of you should be somewhere else. Trust me, I’m on the radio.', 'He’s in a green van. No, a blue boat. He’s in the sky, everybody look up.'];
const KEVIN = ['Hello. This is Kevin. Some of you know me from the one star review.', 'I am going to read the traffic now. There is traffic. That was the traffic.', 'I have removed the jokes from this show. You’re welcome.', 'The weather is outside.', 'Here is a song. I have not heard it. I don’t like music.', 'A caller asked where Lou went. I said, on a trip. The caller said, a long one? I said, I would think so.', 'This show is now thirty percent shorter. I measured.', 'Crime is up. I read that somewhere. I don’t remember where.', 'I would like to give this job three stars.', 'Dot’s Diner asked me to say the coffee is good. The coffee is fine.', 'I sit in the chair. The chair squeaks. I understand Lou a little better now.', 'Good night. It is not night. I just wanted to practice.'];
const KEVIN_NEWS = ['There was a robbery. It was big. I have no further thoughts.', 'Somebody stole something expensive. The owner is sad. More on this never.', 'The police are looking for a person. If you see a person, call the police.'];
const TOWN_NEWS = { shut: ['Another little store closed this week. There’s a sign on the door. It says, you know who you are. Do you?'], reopen: ['That store’s open again. New owner, new locks, and a man by the door who doesn’t blink.'], mural: ['There’s a new painting on a roof in this city. A helicopter pilot called me and said it’s the best thing he’s ever almost crashed into.'], free: ['There was a secret prison in this city. There isn’t anymore. That’s the whole story, and I can’t believe I get to say it.'] }, KEVIN_FREE = 'There was a secret prison. I would give it zero stars.';

/* ---------- what they call you ---------- */
const NICKS = {
  quiet: { n: 'The Whisper', d: 'Nobody hears a thing', l: ['The cops have a name for whoever’s doing these jobs. The Whisper. Because nobody ever hears a thing. I wish I’d thought of it.', 'If you wake up and something’s missing and nothing’s broken, congratulations. You’ve met The Whisper.'] },
  loud: { n: 'Boomtown', d: 'Everybody hears it', l: ['The cops have a name for our guy now. Boomtown. You don’t need a radio to hear him coming.', 'If you hear a bang tonight, it’s either a truck, or it’s Boomtown. Trucks usually stop after one.'] },
  crash: { n: 'The Dent', d: 'Ask any wall', l: ['They’ve finally named him, folks. The Dent. If you own a car, a mailbox or a wall, you two have met.', 'The body shops on Mercer Street would like to thank The Dent. They’re all sending their kids to college.'] },
  fists: { n: 'Knuckles', d: 'No gun, no manners', l: ['There’s a new name in town. Knuckles. No gun, no mask, no manners.', 'A dentist called in tonight. He wants Knuckles to know that business has never been better.'] },
  slip: { n: 'The Eel', d: 'They had him, and then they didn’t', l: ['The cops lost him again, so now he’s got a name. The Eel. Because they keep having him, and then they don’t.', 'A cop called in. He said, I had him. I said, sure you did. He said, he was right there. I said, that’s The Eel, buddy.'] },
  lives: { n: 'Nine Lives', d: 'Keeps getting up', l: ['They’re calling him Nine Lives. That’s generous. I’ve been counting, and we’re way past nine.', 'Nine Lives got shot again last night. He’s fine. He’s always fine. I stub my toe and I’m out for a week.'] },
};

/* ---------- your crew, in the passenger seat ---------- */
const CARTALK = {
  Dee: { l: [['I can’t keep a secret. I’m telling you that now. I told my sister about her own surprise party. Twice.'], ['You know I drove a school bus? Three years. I’d still be there if I hadn’t robbed the one place across from the bus stop.', 'The kids cheered. That’s what I remember. They all cheered.'], ['My mom thinks I deliver flowers. So I bring her flowers every Sunday. It’s costing me a fortune.', 'She told me last week that she knows. She just likes the flowers.']], crash: 'Hey! That was a wall! We talked about walls!', cops: 'Left! No, your other left! I’d be so much better at this!' },
  'Big Otis': { l: [['You ever notice Gerald’s hand? Four fingers. Don’t ask him about it.', 'I asked him about it. We didn’t talk for a month.'], ['I’m learning to bake. Don’t laugh. I made a loaf of bread last week. Came out perfect, and I had nobody to show.'], ['Everybody thinks I’m the scary one. I’m just big. Sloane’s the scary one.']], crash: 'My neck. That’s my neck.', cops: 'Say the word and I’ll lean out the window.' },
  Wren: { l: [['I got into the city’s computers once. There’s a building in there with no address. It pays its power bill every month, and the bill is huge.', 'I looked away for a second and the page was gone. I’ve never found it again.'], ['I learned all this at the library. One lady there never kicked me out at closing. She’d turn off every light but mine.', 'I buy them new computers every year. They think it’s a charity.'], ['I don’t like cars. I don’t like outside. This is nice, though. Don’t tell anyone.']], crash: 'I would like to go back to my room now.', cops: 'There are four cars behind us. Five. I’m going to stop counting.' },
  'Old Walt': { l: [['I’m in bed by nine. Every night since 1981. If you want something opened at midnight, let me nap first.'], ['You and your friend got set up. Everybody in my line of work knew it. Nobody knew who. That’s the part that bothered us.'], ['My wife could open a safe faster than me. She’d do it with a cup of tea in one hand.', 'I still make two cups.']], crash: 'Every bone. Every single bone.', cops: 'In my day they had one car. One. And it didn’t like hills.' },
  Marcy: { l: [['You want to know how I never got caught? I leave early. That’s the whole trick. Everybody else wants one more bag.'], ['I knew the driver who was supposed to pick you two up that night. He heard about it on the radio before he even started the car.', 'Think about that. The radio had it before the cops did.'], ['I’ve got a bag packed in every car I own. My sister says that’s sad. I said, which one of us has been to prison, Carol?']], crash: 'I’m going to pretend that didn’t happen.', cops: 'Relax. Don’t go faster. Go boring. Nobody chases boring.' },
  Sloane: { l: [['I don’t talk in cars.', 'This is a good car, though.'], ['I was a guard once, for one day. They drove us there with bags on our heads. I stood in a hallway with a red line on the floor.', 'I never saw the outside. I never got paid, either.'], ['Otis brought me bread. I didn’t know what to do, so I ate it. It was good. Don’t tell him.']], crash: 'Again?', cops: 'Keep it straight for two seconds. That’s all I need.' },
  Ines: { l: [['Radios go weird in one part of this town. You ever notice? Just static, for a block or two, then it’s fine.', 'Somebody’s doing that on purpose.'], ['I can turn off any street in this city. There’s one building where the lights don’t even blink. Who needs power that badly?'], ['My ex was a cop. He still has my toaster. So who’s really the criminal?']], crash: 'I just got this phone.', cops: 'Give me ten seconds and every light ahead of us is green.' },
  Fitz: { l: [['I broke into a bank once and didn’t take anything. I left a note. It said, get better locks.', 'They did. That was very rude of them.'], ['There was one job I turned down. A company wanted locks that only open from the outside. Dozens of them. For small rooms.', 'I asked what it was for. They paid me to forget that I asked.'], ['I’ve never owned a key. I pick my own front door every night. My neighbors hate me.']], crash: 'Oh, that’s coming out of my share.', cops: 'This is wonderful. Is it always like this?' },
  Tino: { l: [['Trees! Look at that. That’s a tree. I forgot they move.'], ['Can we go to Dot’s? I’ve been thinking about Dot’s for four years.'], ['You really came and got me. I told everybody you would. I told them every day.', 'I didn’t always believe it.']], crash: 'I survived that place for this?', cops: 'This is just like old times! I hated old times!' },
};

/* ---------- getting him out ---------- */
const TINO_OUT = {
  start: 'That’s everything. Twelve numbers and the card. There’s nothing left to plan. Find that door, and go get your boy.', // Gerald, when the last mission begins
  yell: ['Hey! Hey, over here!', 'Third time I’ve heard shooting. This one’s new!'],
  found: 'No way. No way! You found it! You actually found it!', out: 'I’m out. I’m out! Give me something to shoot with. I’ve had four years to practice with a broom.', lift: 'That’s the elevator! Go, go, go!',
  air: 'That’s air. That’s real air. Okay. Okay. Take me home.', here: 'Wait. It was here? I was here the whole time?',
  home: ['So this is home. It’s got a window. It’s got a window!', 'I knew you’d come. I told everybody. After a couple of years I was mostly telling myself.'],
  end: { '': 'We still don’t know who set us up. You know what? Tonight, I don’t care.', know: 'You know who did it, don’t you? I can see it on your face. Tell me tomorrow.', go: 'And you let Lou go. I’ve been thinking about that. I might call him sometime. Is that weird?', scare: 'I hear Lou left town in his slippers. I shouldn’t laugh. I’m going to laugh.', work: 'And Lou works for us now. Every night, I’m going to call in and ask for the same song.', kill: 'I know what you did to Lou. I’m not mad. I just keep thinking, he was the one who always picked up.' },
  gerald: 'A place that doesn’t exist, and you walked in the front door. Thirty years I’ve planned jobs. Nobody’s ever done that.', nar: 'Tino’s home.',
};
const DIGIT_AT = { laundry: 'It was on the band around the laundromat’s money', jewel: 'It was scratched inside the case for the Sterling Star', convoy: 'It was painted on the inside of the truck door', museum: 'It was on a tag under the crown', bank: 'It was in a box in the vault, all by itself', train: 'It was stamped into one of the gold bars', printer: 'It was hidden in the corner of a printing plate', casino: 'It was on a poker chip in the owner’s own box', movie: 'It was written inside the lid of the jewel case', yacht: 'It was carved into the back of the safe room door', evidence: 'It was on the last page of Tino’s file', airport: 'It was painted on the bottom of a crate' }; // where each number of the door code turns up
const PAPER_OUT = { head: 'A PRISON NOBODY KNEW ABOUT', quiet: 'It’s missing one man, and nobody heard a thing', shots: 'It’s missing one man, and everybody heard it', loud: 'Forty men walk out of a building nobody can explain' };
