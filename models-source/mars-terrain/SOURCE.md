# The ground about the rovers on Mars

`build.mjs` cuts a box about each rover from USGS's mosaics of the ground: a grid of heights,
20 m apart, and an orthophoto, about 4 m a pixel, into `web/public/terrain/<site>/`. It reads
the mosaics straight from USGS's server a row at a time (they are several gigabytes each),
so nothing is downloaded whole. `npm install`, then `node build.mjs gale <out>` and
`node build.mjs jezero <out>`; Jezero takes about ten minutes. `PARTS=heights,ortho,context`
builds only those parts, keeping the others.

About each box, 1.25 degrees every way, a coarser grid of heights every 0.01 degree (about
600 m), `context.bin`, which the app draws the ground about the box from: *Mars HRSC MOLA
Blended DEM Global 200m*, version 2 (Fergason, Hare and Laura, 2018, USGS Astrogeology;
HRSC: ESA/DLR/FU Berlin, MOLA: NASA/GSFC), each point the mean of the 200 m pixels about it.
https://astrogeology.usgs.gov/search/map/mars_mgs_mola_mex_hrsc_blended_dem_global_200m

## Gale (Curiosity)

- Heights: *MSL Gale Merged DEM 1m*, version 3 -- HiRISE, CTX and HRSC elevation models tied
  to MOLA. Calef III, F. J. and Parker, T. (2016), PDS Annex, USGS.
  https://astrogeology.usgs.gov/search/map/mars_msl_gale_merged_dem_1m
- Orthophoto: the colour version of *MSL Gale Merged Orthophoto Mosaic 25cm*, version 3,
  `MSL_Gale_HiRISE-LRGB_78quads_sharp_cog.tif`. Same authors; originators JPL-Caltech, NASA,
  USGS Astrogeology and the University of Arizona. Use constraints: none.
  https://astrogeology.usgs.gov/search/map/mars_msl_gale_merged_orthophoto_mosaic_25cm

## Jezero (Perseverance and Ingenuity)

- Heights: *Mars 2020 Terrain Relative Navigation HiRISE DTM Mosaic*, 1 m (Fergason et al.,
  USGS, CC0 1.0), and where it has nothing -- west of 77.2229 E, past the crater's rim where
  Perseverance is now -- the CTX one made for the same landing, 20 m, its heights within
  0.4 m of the first's where both have some.
  https://astrogeology.usgs.gov/search/map/mars_2020_terrain_relative_navigation_hirise_dtm_mosaic
- Orthophoto: *Mars 2020 Terrain Relative Navigation HiRISE Orthorectified Image Mosaic*,
  25 cm, and the CTX one, 6 m, where it has nothing, brought to its brightness by the
  straight line that best matches the two where both have some. HiRISE's red band alone:
  coloured with the planet's own map there (`web/public/textures/mars.jpg`), the box's mean
  made that colour.
  https://astrogeology.usgs.gov/search/map/Mars/Mars2020/JEZ_hirise_soc_006_orthoMosaic_25cm_Eqc_latTs0_lon0_first

HiRISE: NASA/JPL-Caltech/University of Arizona. CTX: NASA/JPL-Caltech/MSSS.

## Spirit, Opportunity and InSight

`hirise.mjs` cuts a box 2.5 km every way about each -- inside the terrain model's strip, so
Spirit's is narrower to the east -- as `../moon-terrain/build.mjs` does on the Moon: heights
every 10 m, each the mean of the model's 1 m points about it, and the orthophoto at 1.22 m a
pixel. Where the strip ends inside the box, the global blend's heights stand in, brought to the
model's level by their mean difference, and the photo fades into the planet's map over 150 m.
The ground about each box is the same global blend, each point the mean of its 200 m pixels.

The terrain models are read from the HiRISE archive 32 MB at a time. Their orthophotos are JPEG
2000, which Node cannot read: download each `<name>.JP2` and `<name>.LBL` into a folder of their
own, decode each with `python -I jp2raw.py <name>.JP2 <name>.raw` (Pillow, with OpenJPEG), then
`node hirise.mjs all <that folder> <out>`.

All from the HiRISE team (McEwen et al. 2007; Kirk et al. 2008), NASA/JPL-Caltech/University of
Arizona, https://hirise.lpl.arizona.edu/PDS/DTM/ -- the orthophoto is the `RED_C` one, the
image's red band at the model's 1 m, made the colour of the map the app draws Mars with
(`mars-photometric.jpg`) about the box, its 5 x 5 pixels there, so it meets the map it fades
into:

- Spirit, at Troy beside Home Plate in the Columbia Hills: `DTEEC_001513_1655_001777_1650_U01`,
  orthophoto `PSP_001513_1655_RED_C_01_ORTHO` (2006).
- Opportunity, in Perseverance Valley on Endeavour crater's western rim:
  `DTEEC_018701_1775_018846_1775_U01`, orthophoto `ESP_018701_1775_RED_C_01_ORTHO` (2010).
- InSight, on Elysium Planitia: `DTEEC_037262_1845_036761_1845_U01`, orthophoto
  `ESP_037262_1845_RED_C_01_ORTHO` (2014, taken to choose its landing site, so the lander is not
  in it). A gap between two of the camera's detectors runs north-south east of the lander; the
  planet's map shows there.
