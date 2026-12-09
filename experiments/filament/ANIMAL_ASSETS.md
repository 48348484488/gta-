# Licensed animal model shortlist — Vale da Bruma

Do not ship models until visual review, GLB validation, rig/clip inspection, origin/scale calibration, and device profiling. These are candidates, not yet integrated assets.

| Species / source | License | Download / details | Budget notes |
|---|---|---|---|
| Amazon milk frog by Animundo | CC BY 4.0 | https://animundo.app/animals/amazon_milk_frog/ | 688 triangles, 54 KB, eat/idle/run/sleep/walk |
| Piranha by Animundo | CC BY 4.0 | https://animundo.app/animals/piranha/ | 1500 triangles, 79 KB, six clips including swim; example freshwater fish, do not silently relabel species |
| Dairy cow by vinish.dev | CC BY 4.0 | https://vinish.dev/free-3d-models/farm-animals | Rigged; original farm models commonly 53–74k triangles, too heavy unmodified |
| Realistic domestic animals by Mint | CC0 | https://mint.gg/free-3d-models/collection/domestic-animals/realistic | ~19k triangles per asset, verify rig before use |

CC BY 4.0: https://creativecommons.org/licenses/by/4.0/
CC0: https://creativecommons.org/publicdomain/zero/1.0/

Target mobile budgets: 1–3k triangles for close cattle, 500–1500 for hens/birds, 300–800 for small frogs/insects, 500–1500 for fish. These are targets, not measured FPS guarantees. Preserve actual species proportions, use one shared GLB per species with instances, animation clips driven by the existing ecology, distance-based LOD. Keep the original renderer until model substitution is validated. Review licenses for each specific asset, including textures and animations; attribution accessible in game and distributed APK.

## First integration

Two experimental Animundo proxies: up to three near-camera fish and two frogs share per-species mesh resources. The original species behavior is unchanged; these are visual prototypes, not scientifically accurate species replacements. Original distant fauna remains in the existing batch. Runtime uses gltfio animation and bounded distance culling. Validate orientation, size, species selection and appearance on a real device before production.

### Expanded rigged-model pipeline

Chaffinch (Animundo, CC BY 4.0): 900 triangles, six clips including flight. https://animundo.app/animals/chaffinch/ . Dairy Cow (vinish.dev, CC BY 4.0): 60,435 original triangles, Idle/Walk/Trot/Gallop/Graze. The optional Blender preprocessing step must pass the 6,000 triangle and rig/clip checks before shipping. One nearby detailed cow; fallback otherwise. Hen candidate (54,562 triangles): https://vinish.dev/free-3d-models/chickens-ducks-and-geese ; not integrated until a mobile-ready animated version is verified.
