# AnhDevCapital - interactive portfolio

React 19 + Vite + React Three Fiber. Portrait is the owner-supplied 2D image; rings, crystals, particles, floor are real Three.js geometry. The full-width multicolor music columns use an absolutely positioned transparent canvas in the lowest fixed background layer. It fades upward, consumes no layout space and sits behind the transparent Three.js canvas, portrait, text and controls.

## Run

```sh
pnpm install --frozen-lockfile
pnpm dev
pnpm test
pnpm build
```

Vite defaults to http://127.0.0.1:5173. `dist` is the production static build.

## Design and interaction

The app occupies one 100vw × 100svh viewport. Studio → Profile → Project → Loved cloud photo timeline → credentials each has a dedicated interface. A wheel gesture or swipe commits a whole step and finishes an 820ms transition at an exact stop. Trackpad momentum is gated so one gesture cannot skip several screens. Header jumps render only the source and destination panels. The timeline has eighteen depth stops before the credentials view; only the photographs recede between those stops.

Profile content was read from the supplied CV site https://cv.anhdevcapital.com/ on 2026-11-14: David Ngo; Full-Stack/Solidity; experience at Space T, TuoiTreSoft and Namtech; technical stack, email and GitHub. AI Automation comes from the user's supplied project brief. The app displays that information directly, with no links out to a separate profile/CV. Employment entries reflect the source CV, not independent confirmation of current employment.

The audio component and its absolute background canvas stay mounted outside the screen panels. Music, volume, FFT columns and the full-width seek bar remain visible/persistent across all view changes. A compact playlist popover lets you choose local tracks without leaving the app. Studio navigation returns to view 01. The exploratory camera UI has been removed. Hidden panels are inert and excluded from accessibility navigation.

The approved right-side headline is BEYOND THE ORDINARY, with the supporting line Code. Intelligence. Possibility. The headline uses two rows of uniformly sized 3D letters. Only the My profile and Selected work actions retain decorative arrow icons. The original gold logo is downloaded from https://anhdevcapital.com/logo.png and served locally. Navigation is Studio / Profile / Project / Loved / Chứng chỉ. Loved contains only the cloud photo timeline; credentials are a separate primary-navigation destination. There are no Loved subtabs. All projects live in the main Project collection: Space T, Anh Dev Capital and the ongoing AI Automation project; the latter has no link until supplied. The company Project view uses the Space T page and screenshot from the supplied CV.

The first-view title is real extruded Three.js geometry rendered by React Three Fiber, centered in the right half of the viewport. Beveled letters assemble in depth, reflect local light panels and tilt with the pointer. Returning from Profile remounts the title entrance; Reduced motion shows the complete static title. The title canvas is released on the profile view. The uppercase subset font is derived from Rajdhani Bold under SIL OFL (public/fonts/LICENSE-studio-title.txt). Design references were browsed from https://threejsresources.com/showcase, including Kaishift and Kurt Allen; no reference assets are copied.

## Audio soundtrack and real FFT

The player uses three downloaded local MP3 files: SoundHelix Song 1, 2 and 3 by T. Schürger / SoundHelix. Files are in public/audio/soundhelix-{1,2,3}.mp3 (ignored by Git). Source and usage credit: https://www.soundhelix.com/audio-examples ; attribution is shown in the playlist and public/audio/CREDITS.txt. Playback, seeking and switching only request local files; no YouTube iframe, external music API or external credit link is used by the player. Previous/next wrap around; finishing a song advances to the next track. Selecting a track starts it. Pause music keeps the current position.

Replace tracks by placing audio files in public/audio and updating src/playlist.js. After a fresh clone download these three files from https://www.soundhelix.com/examples/mp3/SoundHelix-Song-1.mp3 (also Song-2.mp3 and Song-3.mp3), or provide your own files and update the manifest. The old my-heart.mp3 and midnight-signals.wav are unused.

Pipeline: HTML audio → GainNode → AnalyserNode → output. FFT size 2048 produces 1024 measured frequency bins, grouped logarithmically into 96 columns. No synthetic timer/sine-wave spectrum remains. Silence, Pause and volume 0 clear the columns. Seeking changes the measured audio segment. Autoplay is attempted; when Web Audio is blocked, Enable music sound starts the audio/context through a user gesture. Reduced motion disables spectrum motion. There are no animation Pause/Reset controls in the interface; the scene animates without user-facing camera controls.

Verified in browser: local media requests, selected-track playback, previous/next wraparound, automatic advance at the end of a track, music pause and audio-element persistence across profile navigation. Earlier FFT checks confirmed changing measured bins and clearing on silence/pause/zero volume.

## Replace portrait

The current owner-supplied image is `public/images/anh-dev-capital-portrait.png`. `.portrait-sample` controls cropping and the lower fade. The original image is preserved without retouching.

## Source and validation

- `src/main.jsx`: fixed-viewport navigation, dialogs and controls.
- `src/ProfileView.jsx`: inline profile content and responsive layout.
- `src/HeroIntro.jsx`: centered first-view typography and navigation actions.
- `src/HeroTitle3D.jsx`: physical 3D letter materials, lighting and Fiber animation.
- `src/title-geometry.js`: centered extruded letter geometry, covered by a Node test.
- `src/Scene.jsx`: portal, camera, scroll stage and postprocessing.
- The segmented decorative equalizer is drawn by `src/AudioPlayer.jsx` into a viewport-wide transparent canvas behind the content.
- `src/AudioPlayer.jsx`: HTML audio/Web Audio FFT, compact Play/volume controls and the full-width background columns.
- `src/playlist.js`: local track manifest and wraparound selection; covered by a Node test.
- `src/studio-motion.js`: measured FFT grouping and bounded view navigation, covered by three Node tests.
- Four earlier geometry/blink tests remain for legacy helper code; they do not validate the current portrait.

Anime.js has been removed; animation uses the existing Three.js/Fiber stack. Google Fonts have system fallbacks. Production bundle still triggers Vite's size warning. Audio autoplay depends on browser policy. No real-phone GPU/FPS benchmark or deployment performed.

Icons: selected official Lucide SVGs are vendored as a local sprite in `public/icons/lucide.svg`; license is in `public/icons/LICENSE-lucide.txt`. No additional package or icon CDN is required.

The portrait and room are below the dark footer gradient. The FFT is above the portrait/fade but below every text label and control; the portrait caption is a separate content layer so the fade cannot dim it. The visualizer remains full-width and consumes no layout space. Scroll to profile has a gently moving arrow that reverses for the return action and respects reduced-motion preferences. Loved music selections use the same audio player and preserve one audio graph.

Sunlight is a Three.js sphere cropped by the left viewport edge plus an additive shader halo across the background (src/Sunlight.jsx). It uses no image asset or external texture, scales with the viewport and reveals once with a smooth brightness ramp, then remains steady. Fine surface noise has been removed to avoid shimmer. The scene fades in when mounted, the portrait fades in after its image loads, and title letters start hidden until their initial pose is ready. Reduced motion bypasses the entrance animation.

## Cloud photo archive

The reference https://karma-tracks.com/all was visually inspected. The archive uses a pale sky, layered peach/gray Cloud billboards from the installed Drei component, and 162 small photo planes scattered at different world depths. It supports drag/WASD panning, filtering sample photographs by title and clicking to enlarge a photo. Scrolling inside the archive moves the photo world away in full depth steps. The reference website's code and proprietary assets are not copied. Cloud sprite source: public/images/journey/CLOUD-SOURCE.txt. The archive currently contains 34 distinct local sample photographs across 162 frame instances and 18 depth stops. Start / Middle / End controls and a depth counter support longer-scroll testing. Future frames fade in as they enter camera range, so the later stops are not empty. Temporary scenic photos are local Unsplash samples, credited in public/images/journey/CREDITS.json; they are not personal records. Replace src/personal-content.js with actual photos and dates. No certificates are invented; the credential gallery explicitly awaits real documents.

The atmosphere follows the chapter: the original sun and sunset remain, with a small animated coastal reflection above the music on the lower right. The night views use a larger NASA-textured moon that moves in from the right at a deeper Z position, an additive star field / galaxy and orbiting geometric spacecraft. The photo archive is the morning scene: bright sky, moving clouds, drifting instanced dew and animated condensation shaders on the photo surfaces. Reduced-motion mode freezes ambient movement.

Credentials use a gold/purple exhibit and open a native detail dialog from either the Three.js image or its keyboard-accessible preview button. `src/credential-art.js` derives the exhibit from verified records in `src/personal-content.js`; the seven distinct owner-supplied certificate/award photographs are shown in their original pixels, with display-only corner projection for crop, rotation and perspective. The modal displays the full-size source image. School information, interests and background are transcribed from the owner-supplied MyCV.pdf.

Work is a single showcase with three scroll stops. Space T pairs a large interior visual from the company's public site with the original product screenshot from the owner's CV. This interior is illustrative company imagery, not an interior-design credit claimed by the portfolio owner. Source: https://spacet.vn/ and https://static.spacet.vn/image-resized/1440x1440_max/img/actual-works/2026-01-21/6970ae9c2a5b3ee6dd261eff.webp . Loved has no project chapter, selector or personal-project scene; both scrolling and its header menu go straight to the photo archive.

The Profile view retains the owner-supplied portrait at 22% opacity, shifted left along the original entrance path behind the content; it fades away before Project. Space T now shows its images in a curved Three.js gallery. Extra company images use the same public Space T actual-works catalogue and are illustrative, not claimed design work. The Loved layout was compared again against Karma: smaller photographs, depth-coherent arrival positions, quieter search/status text and subdued grey/peach cloud banks. Personal photo assets and the original project's branding are not copied from Karma.

Navigation labels are Studio / About / Work / Loved / Milestones, in English. Work has three scroll stops inside its single full-screen scene (no project tabs). Each image opens the existing full-size photo dialog. Each project has a different scene: Space T uses a draggable curved photo gallery; Anh Dev Capital uses a gold reflective emblem and orbital elements; AI Automation uses an animated node network and data pulses. About has no inner scrollbar; only the portrait image receives the fading opacity, while text and the view retain full contrast. The bottom scroll cue is smaller and lower.

Work visual research (viewed in the browser): https://tympanus.net/Tutorials/InfiniteCircularGallery/ (OGL reference adapted to the existing R3F stack), https://threejs.org/examples/webgl_materials_cubemap_dynamic.html (reflective materials), https://threejs.org/examples/webgl_buffergeometry_drawrange.html (particle/line networks). Implementations are original adaptations using installed Three.js/Drei; no demo assets or additional libraries are imported. Capital and AI previews remain concept visualizations until original product media are supplied. Reduced-motion freezes ambient animation while leaving direct gallery dragging enabled.

Connect is the final full-screen chapter and primary-navigation item after Credentials. It contains the public GitHub / LinkedIn / Facebook links from https://github.com/davidngo239, the owner's website, the existing contact email and a name/email/phone/subject/message form. Delivery reuses the public browser EmailJS service/template/key and fixed recipient from the CV site's existing form. `src/contact.js` uses the EmailJS REST API without adding its SDK dependency, validates fields and keeps the original from_name/from_email/from_phone/to_name/to_email/message template mapping. Subject is prepended to the message so the existing template retains it. The form disables repeated submissions and retains input on provider/network failure; it resets only on a 2xx acknowledgement. A provider acknowledgement is not proof of final inbox receipt. Timeout/network-interruption text treats delivery as unconfirmed. No private API key is stored. Unit/browser tests mock delivery; do not send real test emails without the owner's instruction. The allowlist/quota of the existing EmailJS account can affect deployment. Copy-email has success/error feedback.

Milestones is the navigation label for the certificate/education chapter. The shared Canvas event manager filters invisible ancestors and scene ownership before dispatching any Three.js pointer event, and DOM controls/text panels do not raycast into exhibits behind them. Starting navigation closes photo/certificate dialogs and clears their state; returning to a view does not reopen an old preview.

Personal data is centralized in `src/assets/profile.json` and professional case studies in `src/assets/professional-work.json`. The owner-supplied MyCV.pdf is the source for education, awards, employment, interests and contact details. The owner explicitly updated total experience to 8+ years in digital engineering; specific technology stacks are not listed. About opens additional background, and Space T opens the professional work archive. The original PDF is not published. Internal Work transitions fade and move both the Three.js exhibit and its accompanying copy, with immediate changes in reduced-motion mode. Personal timeline photos and the future AI Automation URL are still needed.

Milestones now uses `src/assets/credentials.json` and original photographs in `public/images/milestones/`. Four-corner framing is shared between Three.js texture projection and the responsive document dialog. No text, seal, signature or hidden content is regenerated. The Startup prize is Second Prize as shown in the supplied board photograph. The Nguyễn Thanh Cơ document is excluded at the owner's request. Duplicate academic and participation photos are omitted in favor of the clearest complete source. The CREATION and Startup photographs retain occlusions present in the originals. A full-resolution original link remains available in every detail dialog.

## Mobile layout and verification

`src/mobile.css` contains the phone, tablet portrait and landscape rules. `src/mobile-layout.js` shares exhibit sizing across the main scene and chapter exhibits, including safe-area insets. Each chapter remains a full viewport. About adapts to its available container height; additional background stays in its existing dialog. Work text and links flow together below the artwork. Contact scrolls within its chapter and keeps focused fields visible when the visual viewport shrinks. Music remains visible, with larger touch targets and a full-width seek bar.

Browser emulation checked all chapters and all three Work stops at 320x568, 375x667, 390x844, 430x932 and 768x1024. Landscape checks covered 667x375 and 844x390; regression checks covered 1024x768 and 1440x900. Checks include header hit targets, copy above transport controls, document dialogs, nested milestone scrolling, horizontal gallery gestures versus vertical chapter swipes, and all contact fields in a 390x430 viewport. Notch/home-indicator clearance is also checked through injected safe-area values and geometry tests. No real contact message was sent. Physical iOS Safari, actual software keyboards and hardware frame rates remain unverified.

Milestones uses a continuous seven-document Three.js deck with a staggered, overlapping footprint. Horizontal pointer drags and wheel/trackpad gestures over the deck wrap in both directions. The list selects a document and brings it to the front, tracking that selection inside its scroll area. Only clicking a photograph opens its detail dialog; drags suppress that click. Vertical navigation outside the deck remains the chapter transition. Document text, signatures and original-image links are unchanged.

Credential selections now use a timed Three.js transition: the departing document moves backward, the incoming one rises and advances with a small tilt, and opacity eases during the change. The widened stack remains overlapped. Ambient reduced-motion preferences retain a shorter, calmer selection transition rather than an instantaneous switch.

The credential deck keeps a stable frame/photo draw order and fixed transparent depth settings throughout a transition. Departing and incoming documents move monotonically toward their final depth, without an overshoot or an end-of-transition opacity/depth-mode toggle.

Space T preserves its upright curved photo display. Twelve panels extend the same row around a closed 360-degree orbit, using the five existing source images repeatedly. Horizontal dragging, horizontal trackpad input over the gallery and left/right keys rotate without endpoints. Vertical wheel input advances the Work chapters consistently, including when the pointer is over a photograph. There is no separate inner photo ring. Sustained deliberate wheel input advances at a controlled pace; decaying trackpad momentum remains filtered.
