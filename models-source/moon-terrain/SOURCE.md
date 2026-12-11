# The ground about the landing sites on the Moon

`build.mjs` cuts a box about each landing site from the LRO camera team's NAC terrain models:
a grid of heights, 10 m apart, and an orthophoto, the camera's own pixels to at most 4096 a
side, into `web/public/terrain/<site>/`, with the ground about the box from LOLA. It reads the
PDS files a block of whole lines at a time (they are hundreds of megabytes each), so nothing is
downloaded whole. `npm install`, then `node build.mjs <site> <out>` or `node build.mjs all <out>`.

The archive turns away many requests at once for an hour (HTTP 429, Retry-After 3600): the
build asks for 32 MB at a time, one request after another, and a site after another.

## The terrain models

*LRO NAC Digital Terrain Models* (SDP), LROC team, Arizona State University: heights every
2 m from stereo pairs of NAC images, in metres above the 1,737.4 km sphere, and the
orthophotos made from the same images, each a PDS3 image with its label in front.
`https://pds.lroc.im-ldi.com/data/LRO-L-LROC-5-RDR-V1.0/LROLRC_2001/DATA/SDP/NAC_DTM/`, each
product's page at `https://wms.lroc.asu.edu/lroc/view_rdr/NAC_DTM_<SITE>`. Credit:
NASA/GSFC/Arizona State University. Henriksen et al. 2017, "Extracting accurate and precise
topography from LROC narrow angle camera stereo observations", Icarus 283, 122.

| site | terrain model | orthophoto |
| --- | --- | --- |
| Apollo 11 | NAC_DTM_APOLLO11_E008N0234 | NAC_DTM_APOLLO11_M150361817_2M |
| Apollo 12 | NAC_DTM_APOLLO12_E030S3365 | NAC_DTM_APOLLO12_M120005333_2M |
| Apollo 14 | NAC_DTM_APOLLO14_E034S3425 | NAC_DTM_APOLLO14_M150633128_2M |
| Apollo 15 | NAC_DTM_APOLLO15_E261N0036 | NAC_DTM_APOLLO15_M111571816_2M |
| Apollo 16 | NAC_DTM_APOLLO16_E091S0155 | NAC_DTM_APOLLO16_MOSAIC_2M |
| Apollo 17 | NAC_DTM_APOLLO17_E203N0308 | NAC_DTM_APOLLO17_MOSAIC_120CM |
| Lunokhod 2 | NAC_DTM_LUNOKHOD2_E258N0307 | NAC_DTM_LUNOKHOD2_MOSAIC_150CM |
| Chang'e 3 | NAC_DTM_CHANGE3_E444N3406 | NAC_DTM_CHANGE3_M1144922100_160CM |
| Chang'e 4 | NAC_DTM_CHANGE4_E458S1775 | NAC_DTM_CHANGE4_M1303619844_140CM |
| Chang'e 6 | NAC_DTM_CHANGE6_E421S2060 | NAC_DTM_CHANGE6_M1487691414_110CM |

None is published for Surveyor 1, Lunokhod 1, Chang'e 5, Chandrayaan-3, SLIM or Blue Ghost 1:
those sites stay marks.

Each box reaches 2.5 km from the site every way, cut to the terrain model's own extent. Where
the model has nothing -- the edges of its strip -- the heights are LOLA's, moved by the mean
difference between the two where both have some; the orthophoto is transparent there, and the
app shows the Moon's own map, the photo fading out over its last 150 m there (`feather.mjs`)
rather than ending in a line. At Apollo 15 that is the floor of Hadley Rille, which the terrain
model covers and its orthophoto does not; the other of the stereo pair stops at the same place. The orthophoto is the camera's brightness alone, given the colour
of the app's Moon map there (`web/public/textures/moon.jpg`), its mean made that colour.

## The ground about the box

About each box, 1.25 degrees every way, heights every 0.01 degree (about 300 m), `context.bin`:
*LRO LOLA Global LDEM 118m*, March 2014 (LOLA team, NASA/GSFC; USGS Astrogeology's GeoTIFF,
int16 half-metres), read between its four nearest points.
https://astrogeology.usgs.gov/search/map/moon_lro_lola_global_ldem_118m
