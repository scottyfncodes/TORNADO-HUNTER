# Playtesting on an iPhone

What to play, what to look for, and what to send back. One session is about 30 minutes. Play in Safari, in landscape, with the sound on.

## The link

**https://tornado-hunter.vercel.app/?playtest**

`?playtest` changes nothing in the game. It adds a **Copy record** button to the results screen after every fight. The button opens the share sheet, where you can send the record by Messages or Mail or copy it. The record is plain text and goes nowhere else. Send one record per fight, with a line or two of your own if anything stood out.

If you have played before, your progress carries over (it is kept on the phone). To start as a new player, open the link in a Private tab.

## What to play

1. **Skinny Pete, twice.** The first fight teaches. The second shows what you learned.
2. **Big Agnes, once or twice.**
3. **Old Midnight** if you reach it. It is the night fight, and the telegraphs and hearts are hardest to see there.

Don't read up first, and don't ask anyone how it works. Where you get stuck is the finding.

## What to look for

Answer these from memory after each fight. A word or two each is enough.

**The heart.** Inside the storm there is a glowing heart. It shines brighter when you are in range and flares when it opens.
- At rest, between bursts, could you see where the heart was? *(It was dimmed in 2.42. This is the question we most need answered.)*
- When it flared open, did you know that meant *fire now*?

**The coach line.** The line of text across the top.
- Did you read it, or skip it?
- Was there ever one you didn't understand, or one that said something different from what the game wanted? Write down its words if you can.
- Was there ever too much text to read while driving?

**The telegraphs.** The magenta rings on the ground where something is about to land.
- Did you see them in time to drive out? In daylight? At night?
- Did the magenta rings stand out from the ground and the storm? (If you are colour-blind, please say so: one fix under consideration is a dark edge on the ring.)

**The grade.** The letter at the end, with the line under it.
- Did the letter feel fair for how the fight went?
- Did the line under it tell you something you could do next time?

**Anything else.** Any moment it was boring, confusing, unfair or great. A frame drop, a stuck truck, a button you couldn't reach.

## What the record holds

The storm and rig; won or wrecked, and if wrecked, in which phase and at which seat; the time and the grade with its hint; seconds in each of the five phases (chase, weaken, restrain, Dorothy, kill shot); hull left; accuracy, crits and near misses; the share of damage prevented, towns turned, grabs, cut-offs and air time; the share-card rows; and the phone's screen size, touch, quality tier, render scale and iOS version. Nothing that identifies you.

## For the developer

Each record is one fight, in the numbers `src/grade.js` reads. Put human fights beside `tests/fullfight.mjs`'s scripted ones before changing anything in `GRADE` (`src/config.js`). The roadmap in `docs/GAME_DESIGN.md` §11 says what these sessions decide: whether the coach text goes to one line at a time, how the grades are calibrated, whether the resting heart goes back to 2.38's brightness, and whether the telegraph ring gets its dark edge.
