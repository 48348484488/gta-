# Adrian Reyes — experimental articulated character

This directory contains the extracted 46-part PNG atlas, embedded as data URIs in atlas.json, and the character identity / source frame manifest. The existing approved prototype remains the default. The 170 whole-body frame entries are reference metadata, not native animation sequences; their 4096 x 4096 image stays in the separate asset ZIP and is not required for skeletal rendering.

## Candidate export

From repository root, with the original preview server already listening on 127.0.0.1:4173 and the existing CI dependencies installed:

```sh
ADRIAN_ATLAS=android/adrian-assets/atlas.json ADRIAN_PIXEL_SCALE=1 npx tsx android/tools/export-original.ts
```

The parts already have the intended integer 2x enlargement baked in. Do not apply an additional scale by default. Run the normal native host tests and Android build after this export. A successful articulated draw with the candidate must report `ARTICULATED_RENDER ... rig=adrian-candidate` in logcat; normal exports must report `rig=approved-prototype`. A log entry alone does not prove visual quality.

## Local asset checks

46 PNG data URIs decoded, dimensions matched, alpha restricted to 0/255 with both present, pivot and articulated endpoint bounds validated. Eight deliberately invalid candidates were rejected. The original candidate atlas was read back from GitHub and its text matched the source. Source atlas SHA-256 (without a trailing newline): be2d1665ade13bf8a1f858da61480383c1fb5e1faae9fe24187d40ea4c670c21.

## Remaining acceptance gates

- Side torso/pelvis include some visible arm/hand pixels from the concept; concealed surfaces need independent repainting.
- Inspect joints through idle, walk, run, aim and recoil from all headings; verify no gaps or duplicate limbs. Rig rendering currently uses three views with mirrored profile, not eight distinct authored directional views.
- Jump, crouch and reload-specific skeletal poses are not implemented by this asset import. Whole-body frame references are incomplete across directions and not validated temporal cycles.
- Complete native compile, emulator screenshots and physical Android run before promoting this candidate to default. No missions or gameplay logic changed.
