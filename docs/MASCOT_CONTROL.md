# Bii: input, AI control and play

Current physical destinations and continuity: [Visible contact and position continuity](MASCOT_PAINTED_SURFACES.md). Transparent layout rectangles are no longer valid destinations, and chat no longer moves Bii to a fixed corner.

Open **✦ Chơi với Bii** on the website, or the ✦ in the hover bubble. The menu has 21 performances/games with short descriptions and a random-choice button. Selecting a game closes the menu so the character stays visible. The launcher moves away from Bii when it would cover the character. A stop button appears in the performance speech bubble.

## Actions

| Input action | What actually happens |
| --- | --- |
| `wave` | Two new raised-hand poses, with a friendly lean. |
| `dance` | Alternating feet, sideways rocking and rhythmic bounces. |
| `bow` | A forward bow, then straightening up. |
| `spin` | A turn around the vertical axis, followed by a dizzy wobble/stars. |
| `backflip` | A backward somersault with a short vertical arc. |
| `cartwheel` | A sideways roll with rotation and a small lateral excursion. |
| `handstand` | An original extended-arm pose inverted and balanced with a wobble. |
| `pushups` | A horizontal crawl pose lowering/raising repeatedly. |
| `play_dead` | Falling onto the side, staying still, then peeking up. |
| `peekaboo` | A local illustrated box covers Bii while the head ducks/pops out. |
| `juggle` | Three independently animated colored balls, using staggered arcs. |
| `magic` | A wand and a cluster of animated stars. |
| `celebrate` | Raised arms, a bounce and eight pieces of confetti. |
| `heart` | Sitting and sending three floating hearts. |
| `shy` | A face-covering pose, pink cheeks and a small shrinking sway. |
| `laugh` | A laughing face, shaking body and tiny tear drops. |
| `tantrum` | Angry eyes, foot stomps and a steam symbol. |
| `sleep` | Closed eyes, gentle breathing and floating z's. |
| `high_five` | A hand button appears above Bii. Click/keyboard-activate it for a celebration. |
| `follow_pointer` | Bii runs after the pointer **within its current supporting surface**; it does not intercept page clicks. |
| `catch_star` | Click the star; Bii runs to its position on the supporting surface, then celebrates. |
| `say` | Shows up to 200 characters of plain text in the speech bubble. |
| `move_to` | Finds a route to a supported platform, or to the nearest supported surface at viewport coordinates, then walks to the requested x position. |

The first 21 entries are available in the play menu. `say` and `move_to` are programmatic inputs for the future AI flow. These are finite local animations/physics actions, not inference. Original local character poses and CSS/SVG decorations are used; no dependency, paid provider or remote art was introduced.

## Browser and module API

The live component registers `window.biiMascot` after mounting. It is removed on unmount. App code may alternatively import `mascotCommands` and the TypeScript types from `src/mascot/commands.ts`.

```js
const bii = window.biiMascot;
if (!bii) throw new Error('Wait until the mascot feature mounts.');

await bii.run({ action: 'wave' });
await bii.run({ action: 'juggle', durationMs: 6000 });
await bii.run({ action: 'say', text: 'Mình tìm thấy một chỗ hay nè!' });

// Viewport coordinates in CSS pixels. It follows physical surfaces, not a teleport.
const moved = await bii.run({ action: 'move_to', x: 500, y: 450 });
if (moved.status === 'completed') await bii.run({ action: 'celebrate' });

// Or use the current allowlisted geometry. IDs can change after a chapter change.
const targets = bii.getTargets();
const heading = targets.find(target => target.type === 'h2');
if (heading) await bii.run({ action: 'move_to', targetId: heading.id });

console.log(bii.listActions());       // 23 action IDs
console.log(bii.getStatus());         // default, or controlled + action/source/id
bii.stop();                          // false if a user currently owns control
```

`run` resolves `{ id, status, reason? }`. Status is `completed`, `cancelled`, `timeout`, `unreachable` or `busy`. Invalid input and an unavailable mascot reject the Promise. Handle both outcomes. Call `getTargets()` after the first geometry scan and again after changing chapters. It returns only `{id,type,left,right,top,bottom}` from locally allowed geometry: no text content, forms, passwords, tokens or DOM dump.

There is no command backlog. A new AI command replaces the previous AI/default action; its Promise resolves `cancelled`. A user's play action replaces AI immediately. AI commands resolve `busy` while the user is playing, and the public AI stop method cannot stop that user action. Moving/dragging the character and opening chat cancel an active performance. Opening the play panel pauses the active duration, and an independent deadline prevents a permanently held command. Hiding the mascot, an excluded route, a modal or unmount also cancels it.

Performances normally last 2–15 seconds. Optional `durationMs` must be an integer between 1,000 and 20,000 and applies only to tricks or `say`. A move has a 60-second deadline. Other actions have a hard deadline of their duration plus 20 seconds to allow a fall/landing. A trick dropped from a climbing pose first settles through the existing physics; it does not perform an airborne standing routine. Movement uses the existing graph, climb, descent and collision code. An unreachable/disappearing target returns a result rather than silently teleporting or clicking the page.

## Connecting an AI tool-call stream

`mascotToolDefinition` (also available from `bii.getToolDefinition()`) publishes a provider-independent tool name and input schema. Its properties describe which fields belong to each action. The runtime also rejects action-inappropriate fields. Register/adapt that definition for your provider, keep inference credentials on your backend, and dispatch the approved tool payload on the client:

```js
async function dispatchMascotTool(name, argumentsJson) {
  if (name !== 'control_mascot') throw new Error('Unknown tool');
  const command = JSON.parse(argumentsJson);  // never eval model output
  return await window.biiMascot.run(command);
}
```

Your existing trusted transport should call this function when the AI emits a tool call. No transport/backend/provider is configured by this feature. There is no unrestricted `postMessage` listener, remote execution, external script loader or automatic page-context transmission. This is a same-origin application API, not an authenticated remote control server. Do not expose arbitrary JavaScript, CSS selectors, navigation or DOM-click tools to the model. Pass only deliberately selected target metadata if your future AI needs destinations.

Await each command result before sending the next step in a choreography. This gives the future AI a way to react to completion, cancellation, a busy user or an unreachable destination. There is no paid AI call for walking, default play or interaction.

## Default behavior and accessibility

Repeated failed upward attempts at the same destination now produce contextual reactions: the third miss asks for drag-and-drop help with a sad sway/tear; the fifth miss stomps angrily and asks again. Later odd-numbered misses alternate those moods. Only an upward jump/reach that lands elsewhere or a lost climbing grip counts; normal reload falls, user drag release, removed targets and intentional downward travel do not. Reaching the intended surface clears the streak. Reactions wait until grounded and do not replace user control. A controlled move that fails repeatedly resolves `unreachable` with `repeated_failed_attempts`, then the character can ask for help.

Exit intent is a lightweight hint: leaving the viewport near its top or hovering a same-tab external HTTP(S) link can trigger a four-second farewell wave/caption, at most once per 20 seconds. Local chapter links, downloads and new-tab links do not trigger it. No navigation is delayed and no `beforeunload` confirmation is registered. Closing a tab/window, browser Back, mobile app switching or abruptly terminating the browser may provide no opportunity to render a custom farewell; this feature does not promise otherwise. An active user/AI action, chat or play menu takes priority. Listeners are cleaned up on unmount.

Validation for these reactions: real missed-jump simulation verifies counts three/five, ordinary-fall exclusion, sad/help text and tantrum; unit checks cover exit-intent filtering, debounce, cleanup and user-control priority. Full direct Node suite: 97/97 passed. Browser visuals/build remain subject to the existing environment limitations.

After a completed climb/pull-up, Bii automatically performs the existing 3.5-second tantrum (angry pose, stomping and steam) and cycles through three grumpy Vietnamese captions, including “Hừ! Leo muốn xỉu luôn! Đừng reload nữa nha!”. It waits for user/AI control to finish, respects pause/reduced-motion behavior and then releases control back to exploration. Merely falling/landing after reload does not trigger this arrival reaction. The reload fall remains intentional per the user's preference; this addition does not change position recovery or falling physics.

After completion/stop/deadline, the performer releases control back to the original autonomous explorer. When Bii is grounded and resting, every ~25 seconds it may choose a short friendly performance (wave, bow, juggling, magic, peekaboo, laughing or hearts). Idle play is gated by user inactivity, focused forms, chat, modals and the play menu; it never asks a model what to do.

The existing hover text and click-to-chat remain. All play controls, high five and star targets are real labeled buttons. Escape closes the nonmodal play panel and returns focus to the launcher. The panel scrolls independently; it does not navigate the underlying chapters.

`prefers-reduced-motion` disables performance movement/decorative animations, while retaining static poses, speech and button interactions. A star click can succeed without the chase. Requested travel that would move the mascot returns `unreachable` with `reduced_motion`. The default explorer also continues to respect this preference.

## Implementation and checks

- `commands.ts`: action catalog, typed input/result/bridge, strict input validation, single-owner controller, subscriptions and deadlines.
- `performance.ts`: commands coordinated with existing physics, path finding, animation frames, games, idle play and fallback.
- `PlayPanel.jsx`: human-facing catalog and original decorative props.
- `Mascot.jsx`: bridge lifecycle, pointer tracking, controls, safe speech rendering and drawing outside React's frame loop.
- `engine.ts`: reusable graph route selection, controlled walking and autonomy flag; existing autonomous climbing remains covered by regressions.
- `config.ts` / local atlas: `character.tricks` maps specific expressive poses. The atlas now has 25 original 64×64 cells. Replace both state/trick frame mappings when replacing artwork.

Run `npm test` and `npm run build`. The command tests cover input rejection, cancellation, timeouts, user priority, unmount, all trick IDs through the actual performer, multiple-step climbing routes, coordinate travel, surface-bounded pointer following, reduced-motion play, idle entertainment and local atlas bounds. There is no installed compiler typecheck or lint script in this repository. Native-device, browser and future-provider validation must be reported separately from these tests.

### Verification observed on 2026-11-18

`npm test`: **83/83 passed**, including 16 command/performer tests and the existing autonomous-climbing regressions. `npm run build`: passed. Lazy feature JS 41.05 kB / 14.67 kB gzip; CSS 12.81 kB / 3.35 kB gzip; no added dependency. Source inspection found no new network calls, HTML injection or code evaluation in the mascot modules.

In the local in-app Chromium preview, checked the actual play menu, rendered juggling with three independently animated balls, the original upside-down handstand pose, high-five activation/celebration, star chase/reward, pointer following and the global command bridge. AI input returned `busy` during a user game and public AI stop returned `false`. Coordinate travel completed within the arrival tolerance and reported `mode: default` afterward; pausing in the play panel and resuming with Escape also worked. An HTML-shaped `say` payload remained literal text, inserted zero image elements and executed no event handler. Browser console error log was empty during the final checks.

At 320×740 the catalog stayed within the viewport and scrolled independently. High five remained playable under reduced-motion emulation with computed animation `none`. Restored the viewport/media overrides and removed temporary test globals. Saved desktop catalog, mobile catalog, juggling and handstand screenshots. Real AI transport, deployment, physical touch devices and other browser engines were not tested. Visual inspection sampled the named routines above; the remaining routines were checked through the catalog/performer tests, not claimed as individually watched end to end.

## Adding another trick

1. Add its name, user-facing description, duration, pose and caption to `mascotTricks` in `commands.ts`. The typed action union, input allowlist, AI action list and human menu follow that catalog.
2. Implement its distinct motion/effect in `mascot.css` and, if needed, `TrickProps`. Add original/local sprite cells and a `character.tricks` mapping for new poses. For a game, add its interaction handling to `MascotPerformer`.
3. Add a regression for the interaction or lifecycle, then inspect the rendered result in a browser. A catalog label alone does not implement a new performance.
