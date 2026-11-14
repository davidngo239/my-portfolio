# Character asset review

Superseded: the user subsequently chose a standing photo placeholder instead of
a 3D character. The app now uses `public/images/portrait-sample.png`, an AI-generated
transparent cutout. The notes below preserve the earlier asset investigation.

Reference supplied on 2026-11-13; local copy: `assets-source/reference.png`
(ignored by Git). The reference is a visual target, not an asset to use as a background.

## Visual contract

- A real 3D room fills the viewport. Close framing, character on the left,
  large monitor on the right; foreground desk and chair extend beyond the frame.
- Young male face, layered wavy black hair, thin dark glasses, loose dark hoodie,
  headphones around the neck. His left hand supports his cheek.
- Soft warm face light, purple rim from the left, blue rim from the right.
- Plants frame the upper corners, small robot on the left shelf, PC on the right.
- Introduction sits at bottom left with CV and project actions.
- Blink must deform eyelids; hair and leaves move subtly. Pause and reduced
  motion must stop these animations.
- Preserve real geometry and the existing CV/project destinations. Do not add a
  fake video player until actual video content is supplied.

## Evaluated candidates

### Snow v3 — not selected

Source: https://studio.blender.org/characters/snow/v3/

Downloaded from the mirror supplied in the handoff:
https://www.blenderstudio.cn/en/download-source/snow_v3.zip

Credit required by the source: Snow Rig © Blender Foundation | studio.blender.org

Blender 4.5.3 launches successfully on this machine. Inspection and a local
Cycles preview both complete with embedded scripts disabled. Preview:
`assets-source/snow/preview.png`.

The rendered asset has a raised hairstyle with shaved sides and a short-sleeved
T-shirt. It lacks the reference's glasses, hoodie and headphones. Face and body
proportions also differ. It is a usable artist-created rig, but replacing the
current character with it unchanged would not meet the visual requirement.

Several material slots are empty in the downloaded file. The preview assigns
existing named materials to those slots in memory; it does not modify the blend
or certify the original texture setup. This is an evaluation render, not a final
look or an export-ready character. Rig posing, blink baking and GLB export remain
unverified.

Reproduce locally from the repository root in PowerShell:

```powershell
& ./tools/blender-4.5.3-windows-x64/blender.exe -b assets-source/snow/snow_v03.blend --python assets-source/inspect_snow.py
& ./tools/blender-4.5.3-windows-x64/blender.exe -b assets-source/snow/snow_v03.blend --python assets-source/preview_snow.py
```

### Stylized Customizable Avatar — not selected

https://www.cgtrader.com/free-3d-models/character/man/stylized-customizable-avatar-male-free

The publisher lists hoodie, classic square glasses, blink shapes and an IK rig
in the free version. The listing's preview was inspected; its relatively simple
face and crew cut do not meet the reference's hair/face quality. Source files,
download access, and web redistribution terms have not been verified.

### PixoToon stylized male — paid version excluded

https://www.fab.com/listings/7ade4448-893b-4f0a-a5ec-84b8c463756a

The author links a free base mesh separately, but the listing does not establish
that its hair, hoodie and glasses are free. Do not assume the paid outfit is
included in the free base mesh. No purchase made.

## Current checkpoint

No replacement character has passed visual selection. `src/Character.jsx` is
still the rejected procedural implementation. Do not present the site as
visually finished. Next work is to obtain a suitable free character or compatible
artist-made parts, verify the license permits serving the GLB on a public site,
then pose and preview it before integration.

Validation on this machine: `npm ci` succeeded after one network retry;
`npm test` passed all four existing tests; `npm run build` passed with the
existing large-bundle warning. These tests do not validate visual similarity,
new character animations, mobile performance or browser rendering.
