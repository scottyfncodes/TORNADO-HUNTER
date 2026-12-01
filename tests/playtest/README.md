# Automated playtest and lifecycle checks

These are developer tools, not checks: CI does not run them. They need Playwright and Chromium, the same as the other browser suites, and they serve the repo themselves. They play whole fights with the scripted player from `tests/fullfight.mjs`, which drives the chase and works the turret with a thumb's aim, and record what each frame cost and what the game was doing.

## What carries over to a phone

Everything here runs in Chromium. Mobile emulation gives it a 402×666 CSS px viewport, touch, `isMobile` and an iPhone user agent. It runs on a software GPU, with the game's full tier forced and the GPU's name masked.

| Carries over | Does not |
|---|---|
| Which events happen on which frames | Frame intervals (the software GPU sets them here) |
| The game's own main-thread work, relative to itself | GPU cost |
| Resource lifecycles: meshes, textures, shader programs | Safari's garbage-collection pauses (JavaScriptCore) |
| Memory growth from fight to fight | Safari's shader compile times |
| | Heat throttling, the compositor, touch latency |

Real-device results come only from `?bench` and `?perf` on the phone.

## The tools

| Command | What it does |
|---|---|
| `node tests/playtest/lifecycle.mjs` | What each fight leaves behind. It plays Skinny Pete four times, then Big Agnes, the Sisters and Old Midnight, fast-forwarded. After each fight it returns to headquarters, forces a GC, and reports meshes, textures and shader programs alive, the JS heap and the scene's object count; every geometry drawn in the fight that was left undisposed, by owner; and every shader program linked, marking those compiled before. With `BASELINE=tests/playtest/baseline-2.38.json` it fails on a regression. `FIGHTS=pete,pete,...` and `OUT=file.json` are optional. About 20 minutes. |
| `node tests/playtest/play.mjs` | The playtest. All four storms twice, plus Agnes with the grain elevator and with the power lines, at real speed, every frame logged. Options: `ONLY=pete,agnes`, `RUNS=1`, `SP=none`, `THROTTLE=4` (a slower CPU), `SCALE=0.5`, `OUT=file.json`. About 35 minutes. |
| `node tests/playtest/analyse.mjs run.json` | The report: pacing, the game's own work by part, what comes with or before hitches (lift), and the worst frames with their context. |
| `node tests/playtest/analyse.mjs --summary run.json` | The summary as JSON, which is what a baseline keeps. |
| `node tests/playtest/analyse.mjs --compare before.json after.json` | Before and after, side by side. Each side can be a raw run, a summary or a baseline file. |
| `OUT=dir [REF=refdir] [ROOT=checkout] node tests/playtest/shots.mjs` | Visual regression. Seven moments of play (the title, each storm a few seconds into a fight, Old Midnight at night, the Sisters, Agnes on the gun, a later fight) are drawn deterministically and compared pixel for pixel with another build's (`REF`). It feeds the game 1/60 s timestamps and a seeded random stream, and starts each moment at a fixed point on the game's clock. Two runs of one build are identical, so any difference between builds is a real change. `ROOT` draws a different checkout, such as a worktree of the baseline. |
| `node tests/playtest/uploads.mjs` | Which objects send data to the GPU every frame, in each `?bench` scene. |

### Reading the playtest report

**Work spike:** the game's own work on a frame goes over 2× the median of the surrounding 60 frames and at least 4 ms over. This is the hitch measure that means something here.

**Interval hitch:** a frame interval over 1.5× that median. The software GPU sets intervals here, so read it with care.

**Lift:** how much likelier an event is with a hitch than on frames in general. ×1 means unrelated.

## Before and after a change

1. **Lifecycle (decisive).** `BASELINE=tests/playtest/baseline-2.38.json node tests/playtest/lifecycle.mjs`. Counts and memory don't depend on timing, so this one passes or fails.
2. **Playtest (informative).** `OUT=after.json node tests/playtest/play.mjs`, then `node tests/playtest/analyse.mjs --compare tests/playtest/baseline-2.38.json after.json`. Timing varies from run to run; the baseline file keeps two 2.38 runs to show by how much. A difference smaller than the gap between them is noise.
3. **Visual:** `OUT=before ROOT=<a worktree of the baseline> node tests/playtest/shots.mjs`, then `OUT=after REF=before node tests/playtest/shots.mjs`. A change with no intended visual effect must show 0 pixels different.
4. **The existing checks:** `node --test tests/*.test.mjs`, `node tests/perf.mjs` (the low tier's budgets) and `node tests/e2e.mjs`.
5. **Then the phone:** `?bench`, and play with `?perf`.

`baseline-2.38.json` holds the 2.38 lifecycle summary and two 2.38 playtest summaries.
