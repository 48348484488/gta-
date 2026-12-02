# V3/V4 visual decision
V3 diagnostic review: run 46806701733, artifact 15568866522. The actual CPU contact sheets show reduced clothing/face detail and persistent angular knees in V3, so modular V3 is retained for comparison only, not accepted as production art.

V4 restores the detailed V11 art by default, reprojects the upper/lower textures into ten straight limb strips and uses four continuous meshes for arms and legs. Each mesh has a shared central cross-section at the elbow/knee and bounded width in acute bends. Mode 6 compares V11 independent segments (left) with V4 continuous strips (right) under the same pose and camera. Mode 5 still compares V11 and V3 art without changing geometry. V4 is an experimental screen-facing ribbon, not a watertight skinned 3D model. Geometry checks only guarantee finite vertices and exact central joint anchors, not silhouette quality or absence of foldovers. The old source cutouts can still produce visible artifacts. CPU rasterizer approximates GLES. Actual visual acceptance is pending. No game branch changes.

V4 validation request: review actual comparative sheets before accepting.
