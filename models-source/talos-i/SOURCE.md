# Talos I (Prey, 2017): source model

- **Title:** Talos One - 2022
- **Author:** DozzaBB, https://www.thingiverse.com/dozzabb
- **Source:** https://www.thingiverse.com/thing:6734506
- **Licence:** CC BY-SA. Thingiverse's LICENSE.txt says "Creative Commons - Attribution - Share Alike".
- **Downloaded:** 2026-12-09 from Thingiverse as a guest ("Download all files").

| File | What | Size |
| --- | --- | --- |
| `talos-one-2022-6734506.zip` | the kit as Thingiverse gives it: 28 binary STLs, 505,591 triangles, plus its renders | 26 MB |

**How the parts fit.** The STLs sit assembled in one frame, not laid out for printing. The tower is along +z, with the Arboretum's dome at the top, and the labs' arms run along x.

**What `build.mjs` keeps:**
- the core parts;
- the thin shields, `Shields_1`–`7`.

**What it leaves out:** the thick shields (`Thickshields_*`, `shIELD_tHICKS`). They are the same plating made thicker for printing.

**What `build.mjs` does to them:**
- simplifies the 405,963 remaining triangles to 95,623, at an error of 0.004 kit units (32 cm on the 720 m station), with meshoptimizer on the welded mesh. The kit's many coplanar slivers go; up close the plating and the TRANSTAR lettering look the same (Maxi asked for it lighter, 2026-12-09);
- shares vertices only where position and facet normal agree, so the model shades flat;
- adds three painted materials, since the kit has no maps:
  - a dark bronze-grey hull;
  - a copper Arboretum;
  - gold shields;
- quantises and meshopt-compresses the result.

The output is `web/public/models/fiction/talos-i.glb`, 1.3 MB:

```
node build.mjs <unzipped kit>/files ../../web/public/models/fiction/talos-i.glb 0.004
```

**Licence notes:**
- BY-SA means the author is credited wherever the model is shown, with the licence and the changes made.
- The adapted model file stays under CC BY-SA.
- The author's earlier upload of the same station (thing:3698839, "LEGACY") says the mesh began as a game model export that he then remodelled completely in Blender. The station's design is Arkane Studios' (© Bethesda Softworks). The About panel says so.
