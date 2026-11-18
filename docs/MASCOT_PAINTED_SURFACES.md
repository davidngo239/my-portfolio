# Visible contact and position continuity

The main `BEYOND / THE ORDINARY` title now has an explicit Three.js contact adapter (`title-contact.js`). After the entrance animation settles, each of its 17 letter meshes is projected through the actual title camera and rasterized into its own silhouette mask. The detector consumes these masks through the same hand/foot contact system as other painted surfaces. Masks are invalidated/rebuilt on title resize and removed on unmount. The WebGL fallback title is also registered as visible text. The title's decorative `aria-hidden` stage is exempted solely for this adapter; hidden/inert chapters remain excluded. This does not make arbitrary canvases solid.

Validation of this addition: 92/92 tests passed through the full direct Node test list, including actual title geometry/camera projection. Final browser animation and production build remain unverified under the environment limitations described below.

This guide supersedes the earlier rectangle/container-edge behavior described in `MASCOT.md` and its initial validation history. Transparent layout boundaries and viewport side walls are not climbing surfaces.

## Accepted surfaces

- Text: the detector walks text nodes, measures rendered word ranges, then rasterizes each word using its computed font and letter spacing. Collision/contact uses the resulting ink mask rather than the paragraph/div rectangle. Transparent whitespace provides no grip.
- Images: locally readable image pixels provide an alpha mask. `object-fit`, percentage `object-position`, ancestor overflow clipping and the portrait's two-stop vertical fade are applied. The portrait's transparent image margins are excluded, so grips follow its silhouette instead of the image element's box. Unsupported/tainted images are skipped.
- Visible objects: opaque-enough backgrounds and painted borders produce collision masks, including a uniform rounded-corner approximation. Explicit `data-mascot-platform` never makes a transparent empty div solid. Background images, arbitrary pseudo-element drawings and Three.js canvas objects are not inferred as solid boxes.
- The viewport bottom is the sole unpainted floor. There are no imaginary vertical viewport walls. Surfaces above the usable character headroom are excluded so Bii's head remains inside the viewport.

`paint.ts` owns local raster caches and contact sampling. `platforms.ts` produces only masked surfaces plus the bottom floor. The engine follows silhouette side samples while climbing and checks both hand targets against paint. `ContactHands.jsx` draws the arms to those targets instead of leaving fixed sprite hands hanging in empty space. Original climb sprite arms were removed so the contact arms do not duplicate them.

When walking reaches a steep contour, the engine changes to climbing/falling rather than snapping feet directly to a distant upper edge. When no paint is within hand reach, it falls locally. Painted downward transfers use gravity, avoiding a rectangular-edge descent over empty portions of a silhouette. A missing surface does not send the character back to spawn.

These are raster approximations, not exact browser compositor geometry: word baselines may differ slightly from canvas font metrics; image masks are downsampled; complex masks/transforms, occlusion by unrelated overlapping elements and independently rounded corners are not fully modeled. Do not claim the engine understands the Three.js portrait/background or arbitrary visible 3D artwork. It understands the local HTML image's pixels and selected HTML text/objects.

## Continuity

The React component reuses its engine ref when its effect reconnects. Position and facing are saved to optional `sessionStorage` once per second, on pagehide, before Vite full reload, and on cleanup. A fresh mount restores the recent position (30-minute expiry), scaled to the current viewport, then lets physics settle it. No form data or conversation is included. Invalid/blocked storage is ignored.

Reduced motion stops a grounded character in place rather than assigning `x=48`. Opening/resizing chat repositions the popup without moving the mascot. Narrow-screen chat uses available space above/below the current character. Default idle entertainment no longer picks peekaboo, so hiding inside a prop is only an explicit requested game.

Before changing code, a live observation did not record a spontaneous remount or position reset; the reported reset was not conclusively reproduced. Full reloads during ongoing Vite edits and the previous fixed-position branches were identified as plausible sources. The continuity changes cover them, but they are not proof that every possible reset cause is resolved.

## Verification

- Full test entry list: **91/91 passed** using Node 24.21.0 directly on Windows. After the final painted-descent adjustment, all **45 mascot tests** passed again.
- Tests cover transparent padding/empty word columns, silhouette contacts, clipping/gaps, an explicitly selected empty div, reload recovery, reduced motion without position reset and steep-contour anti-teleport behavior.
- Earlier in this implementation, a local Chromium inspection found 61 surfaces (55 text, 2 image, 3 painted objects, 1 floor), with zero unmasked nonfloor surfaces. The portrait was present as a masked image. This was intermediate evidence, not a completed visual verification of the final patch.
- Final browser access became unavailable after the chat environment changed. WSL returned `WSL/E_ACCESSDENIED`. `npm` scripts on the UNC checkout fell back to the Windows directory; direct Node successfully ran the tests. Direct Vite on Windows failed because this WSL dependency tree lacks a usable Windows Rollup native package. No dependencies were installed or replaced to hide that environment issue.
- A previous intermediate WSL build passed before the last painted-contact changes. The final production build, final reload/visual continuity and physical touch-device checks remain unverified. No deployment was performed.

When WSL/browser access is available again, run `npm test` and `npm run build` in `/home/bii/workspace/my-portfolio`, then watch a normal autonomous route on Studio and About. Inspect hand contact on the actual portrait outline and words, and confirm reload/chat/reduced-motion keep the existing position. Do not substitute a forced-climb fixture for observing autonomous behavior.
