# Bii mascot

Current contact rules and continuity fixes: [Visible contact and position continuity](MASCOT_PAINTED_SURFACES.md). That document supersedes the container-edge behavior and older verification claims below.

The portfolio uses React 19, Vite and its existing `useJourney` chapter controller. There is one URL (`/`), no authentication and no AI backend. `main.jsx` lazy-loads one `Mascot` controller outside the chapter panels. The portal renders outside the transformed workspace so coordinates remain viewport-relative and its gestures do not enter the chapter scroller. Changing chapters keeps the controller and its in-memory conversation mounted. Reloading clears conversation; no chat data is written to storage.

## Foundation and licenses

Reviewed on 2026-11-18:

| Reference | Findings | Decision |
| --- | --- | --- |
| [Webmeji](https://github.com/lars-rooij/webmeji) | Small browser engine, frame arrays, pointer dragging and viewport edges. Its README lists arbitrary element edges as future work. [Actual license](https://github.com/lars-rooij/webmeji/blob/main/LICENSE): Unlicense. | Best conceptual reference for a small local controller. No source or sprites copied. |
| [React Shimeji](https://github.com/CarbonNeuron/react-shimeji) | TypeScript core, React bindings, behavior trees, XML/expression parsing and DOM platforms; substantially broader scope. Core package metadata declares MIT, but a root LICENSE was absent at the reviewed URL. Character catalog rights cannot be inferred from the engine's metadata. | Did not vendor or install code with an unverified complete license notice; did not use its character catalog. |
| [Shimeji-ee](https://kilkakon.com/shimeji/) | Java Windows desktop engine; website publishes BSD-style redistribution conditions and disclaimer. | Desktop architecture unsuitable for this site. No code/assets copied. |

The selected practical foundation is a small project-owned TypeScript state machine following Webmeji's frame-map approach, with new DOM collision/navigation behavior. There is **no third-party engine dependency or vendored third-party engine source**. This is an independent implementation rather than an upstream fork. Existing React/ReactDOM dependencies are reused under their installed MIT license notices. No dependencies or lockfile resolutions were added or changed.

`public/mascot/bii-atlas.svg` is original geometric robot artwork created for this project, not an anime character or a downloaded Shimeji skin. See [asset notice](../public/mascot/NOTICE.md). Existing source-code licensing remains unchanged.

## Modules and configuration

- `src/mascot/config.ts`: typed states, frame map, local asset URL, physics, DOM selectors, URL/chapter allowlists, hover copy and navigation policy.
- `platforms.ts`: cached `Range.getClientRects()` for text and bounding rectangles for elements; visibility/exclusion checks; jump/climb graph; swept downward collision.
- `engine.ts`: deterministic physics and state transitions, facing, locomotion, alternating climbing poses, hanging and pull-up movement. RNG can be supplied for deterministic tests.
- `Mascot.jsx`: one engine, one RAF loop capped at 30 FPS, observers, interactions, preference, safe chapter exploration, portal and session conversation.
- `ChatPopup.jsx` / `chat.ts`: nonmodal accessible chat, focus return, Escape, history, retry, cancellation, optional streamed plain text and explicit local demo provider.
- `mascot.css`: scoped styles; matches the studio's dark surfaces and warm accents.

All configuration fields have runtime effects. To disable the feature set `enabled: false`. To change where it appears, edit `allowedRoutes`, `excludedRoutes` and `allowedChapters` together with the actual routing model. Current chapters are Studio 0, About 1, Work 2, Milestones 23 and Connect 24; Loved is disabled in the existing site. Exclusions override URL inclusion. Changing URL history within this app is rechecked by the controller; no router patching is needed.

To support a card or a custom text element add `data-mascot-platform`. Add `data-mascot-exclude` to exclude a subtree. Forms, dialogs, inert/aria-hidden subtrees and the mascot UI are excluded by default. Text geometry is read locally; no text content or input values are collected. Detection is bounded to 240 candidate elements and 180 surfaces. Candidate queries are cached until child-list changes. Geometry is refreshed at most four times per second when dirty, including chapter transitions, scrolls, resizes, font loading and animation completion. The graph updates with geometry, not per frame.

There is a virtual floor above the existing music controls and real viewport side boundaries as fallback climbing surfaces. A climb alternates hand/foot poses against an element edge, hangs from its top, then pulls the body onto the surface. Missing surfaces cause a fall. Long distances are explored through reachable surfaces or viewport walls; this is a small local graph rather than a global path planner.

Autonomous movement prioritizes climbing onto unvisited surfaces and keeps its chosen destination while approaching it. It remembers the last 12 supported surfaces to avoid repeating a floor/control loop. Layout containers and article boundaries provide longer vertical climbs; their lower text lines are reachable by lowering over the container edge, climbing down, then bridging the remaining horizontal gap. A short reach hop is only needed when the hands cannot yet reach a surface; downward transfers fall directly. Near-coplanar overlapping controls are not independent jump destinations. Viewport-edge grips remain on screen, and descending to the floor settles onto it rather than climbing below it.

## Interaction and navigation

Hover or keyboard focus pauses the pet and shows a chat icon with **Bạn muốn gì? Click đi!**. Pointer departure has a 240 ms grace period across the pet and bubble. Click or Enter/Space opens chat. Drag starts after six pixels and captures only the mascot pointer; mouse and touch release restore physics. Touch scroll outside the mascot remains untouched. Escape, close or minimize preserves history and resumes exploration. On narrow screens the character moves above the chat panel to remain visible. The bubble's × hides Bii; **Hiện Bii** restores it. Only this preference is stored in optional localStorage.

`autoNavigateBetweenRoutes` is **false**. This site's only destinations are existing chapters, so enabling it explores the approved chapters via `goTo`, using existing transitions; it does not invent URL routes. After enabling, navigation waits for the configured interval and at least 15 seconds without pointer/keyboard/wheel activity. It is blocked by chat, modals, focused form controls, hidden tabs or `[data-mascot-busy]`. Any external input/change event disables autonomous chapter navigation for the rest of the mount, conservatively protecting unsaved forms and uploads without reading their values. To integrate another app/router replace the `goTo` binding and supply its actual authorized destinations; no external URLs or new windows are opened.

The RAF simulation and geometry work pause in hidden tabs. Reduced-motion users get a stationary single-frame character with functional chat and dragging. Observer/listener/RAF cleanup occurs on unmount; pointer cancellation/lost capture restores physics. Rendering positions and frames use DOM transforms outside React; React rerenders only UI/chat state.

## Replacing the character

Supply a locally hosted horizontal SVG/PNG/WebP atlas with 64×64 cells. Edit `character.atlas`, `character.name` and the `frames` map. The atlas contains 25 original poses mapped to 16 behavior states and expressive trick poses. See [input and play guide](MASCOT_CONTROL.md) for the 21 games and the AI command API. Keep feet at the lower cell edge and climbing hands near x=8/56 and y=12 so grips line up with physics. Preserve independent artwork license notices. The atlas is one cached browser asset; it has no scripts or external resources. For a different cell size/grip geometry, update the renderer and physics offsets together. Header avatar/name should match the configured character.

The header name and avatar follow configuration. Update the default Bii-specific accessible labels and canned demo dialogue as well if replacing Bii with a different named character.

## Connecting real AI later

Pass a provider as `<Mascot provider={provider} ... />`. Implement `MascotChatProvider` from `chat.ts`: `label`, `sendMessage(message, history, signal)` and optionally `streamMessage(...)` yielding text deltas. Implementations must honor `AbortSignal` (close, minimize, unmount or 30-second timeout). Use an approved authenticated server endpoint with server-side credentials and backend input/rate limits. No provider is called except after explicit send/retry. Walking, climbing and every autonomous action require zero inference or network calls.

The included provider is entirely local canned text and is visibly labeled **Demo · không kết nối AI**. It is not a real model. The renderer uses React text nodes, never HTML/Markdown execution; maximum input is 2,000 characters, a response 16,000 characters and history 80 entries. Neither DOM content nor page/form data is passed to the adapter. No new telemetry, remote JS, CDN sprite downloads, secrets, paid services or authentication changes were introduced.

## Verification

Run `npm test` with Node 22.18+ / 24 (native TypeScript stripping), and `npm run build`. The repository has no lint or typecheck script / installed TypeScript compiler; Vite transforms TypeScript but does not typecheck it. No checker was installed just for validation.

`src/mascot/mascot.test.js` covers configuration, exclusions, navigation safety, state transitions, ballistic landing, climbing/hanging/pull-up, disappearing surfaces, interaction priorities, release, geometry updates, reduced motion, demo cancellation, detector caching and observer/listener cleanup.

Development-only browser fixture: `/tests/mascot-browser.html`. It runs the real engine and original atlas against an actual DOM card, supports removing the card, and has an actual `ChatPopup` provider that fails once then streams HTML-shaped plain text. Press **p** to hold/resume an animation phase for inspection. The fixture is not imported into the production build.

### Initial validation, 2026-11-18 (before autonomous-navigation correction)

- Node 24.21.0: `npm test` passed **60/60**, including 14 mascot tests. `npm run build` passed. The lazy mascot JS chunk is 18.51 kB / 7.37 kB gzip and CSS 3.66 kB / 1.30 kB gzip, plus the local atlas.
- In-app Chromium on the live local Vite site: initialized once; exact Vietnamese hover copy; mouse drag entered DRAGGING then released into physics; click opened chat; minimize and close worked; a demo reply survived About → Work with exactly one mascot; dragging with chat open reanchored the popup beside the mascot.
- Real engine/atlas browser fixture: inspected CLIMBING against an actual card boundary, HANGING at its corner, and the resulting supported pose on top; removing the card caused FALLING. This is visual fixture evidence, separate from unit tests and from autonomous browsing of the portfolio.
- Actual chat component fixture: first request displayed an error; retry produced streamed text; HTML-shaped output remained visible text with zero inserted image elements and no duplicate user message.
- Temporary native dialog and `/login` URL test on the local site hid the mascot, then restored it after closing the dialog/restoring `/`. These temporary browser changes were removed. Reduced-motion emulation produced stationary IDLE at the viewport floor. Its media override was cleared.
- At an emulated 320×740 viewport, the chat measured x=8…312 and y=292…732; mascot x=16…80 and y=220…284 stayed visible above it. Captured desktop and mobile screenshots; restored viewport/touch/media overrides afterward.
- No native touch input was verified: this browser rejects `Input.dispatchTouchEvent`. Pointer-based touch handling exists, but physical phone behavior and normal touch scrolling need device verification. No Safari/Firefox run, external AI/backend call, enabled autonomous chapter-navigation run, production deployment, lint or compiler typecheck was performed. Observer/listener cleanup is unit tested; RAF and chat cancellation disposal were also reviewed in source.

### Limits

- DOM text/elements are platforms; objects/text drawn inside the Three.js canvas are not DOM geometry and cannot be climbed.
- Bounded axis-aligned rectangles approximate text, cards and nearby reachability. Rotated/perspective-transformed, clipped/occluded or rapidly moving elements can produce imperfect contact; this is not a full layout/3D physics engine.
- Only the hide preference survives reload; the chat survives chapter changes within the mounted session.
- Real AI, unauthorized routes and cross-URL routing are not configured in this single-page portfolio. No backend was introduced.
- Pause/reduced-motion behavior is implemented and testable, but physical touch-device and cross-browser verification must be reported separately from emulated browser checks.

## Autonomous-navigation correction, 2026-11-18

The initial validation above was insufficient: forcing `climb()` in the browser fixture verified the animation, not whether the real website's autonomous planner selected it. The user's report exposed that gap.

Reproduced with the actual Studio geometry: a seeded four-minute simulation of the original controller reached only `floor` and the nearly coplanar scroll cue, with zero CLIMBING frames. The graph required feet-level reachability, the planner repeatedly chose jump links and discarded long walking destinations after a few seconds. A downward transfer could also immediately collide with its own launch surface, making it appear stuck.

The corrected graph includes hand reach and descent routes. The controller commits to approaches, prefers new climbing destinations, lowers over edges, remembers visited supports and ignores its launch surface until it has genuinely left it. Screen-reader-only titles are excluded; actual content containers/articles/social links are supported. Short text steps preserve the body's current height before pulling up, rather than first snapping it downward.

Final validation: `npm test` **67/67 passed** (21 mascot tests), and `npm run build` passed. Added regressions replay measured Studio surfaces with three deterministic seeds: autonomous exploration must visit the intro boundary, caption, all three biography lines and both action buttons, including ascent/descent, with CLIMBING frames exceeding JUMPING frames by at least 3×. Separate regressions cover stable distant approaches, near-floor controls, downward self-collision, missed-jump recovery, full-width section boundaries and equal climb speed at 5 FPS versus 60 FPS. Physics uses bounded 50 ms substeps (up to 250 ms per rendered frame), rather than discarding elapsed time under a slow frame cadence. No test forces a climb command for the autonomous traversal assertion. The updated lazy JS is 22.46 kB / 8.37 kB gzip; no dependency was added.

On the local website, observed the rendered character enter CLIMBING and move along the actual intro boundary under the normal controller, without injecting a climb command. Continued observing the normal controller until it left that boundary and stood/walked on a biography text line (rendered feet y≈469), confirming a real transfer to text rather than only an isolated climb fixture. Saved `mascot-autonomous-climb.jpg` as browser evidence. Container edges are their actual DOM rectangles; transparent layout boundaries are not necessarily visible drawn lines. Canvas text remains outside DOM geometry. Physical phone and cross-browser limits above still apply.
