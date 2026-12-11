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
