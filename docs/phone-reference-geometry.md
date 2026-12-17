# Phone reference geometry

The 11 supplied images correspond to UI states across six surfaces, not 11 new navigator routes. Coordinates below use the source image's top-left origin. Bounds are `x, y, width, height`, with exclusive right/bottom edges. Opaque shape/fill bounds use connected pixels; feature edges marked “~” are visual estimates. The Android status/navigation bars, marketing frame, and phone bezel are outside VEGA’s content geometry.

| Ref | Original | VEGA surface | Key anchors (source px) |
| --- | --- | --- | --- |
| 1 | 919 × 2048 | Movie Info | Primary opaque shape `190,1151,394,114`; matte starts ~y1566; Trailers heading ~y1618; cards ~y1700 |
| 2 | 828 × 407 | Split phone navigation | Group ~`42,242,604,122`; Search ~`662,242,124,122`; gap ~16 |
| 3 | 919 × 2048 | Home hero, feature A | Primary opaque shape `191,1274,394,114`; hero boundary ~y1567; card shelf ~y1700 |
| 4 | 919 × 2048 | Search discovery | Search solid fill `48,205,823,133`; grid lefts x47/331/616, widths 256/257/256, two 28 px gaps |
| 5 | 919 × 2048 | Home hero, feature B | Same measured primary shape and shelf anchors as reference 3 |
| 6 | 919 × 2048 | Home hero, feature C | Same measured primary shape and shelf anchors as reference 3 |
| 7 | 847 × 1525 | Downloads list | Use inner phone viewport, not the outer frame; first thumbnail ~`120,254,75,111` in source coordinates |
| 8 | 598 × 1300 | Framed Home variant, information action | Primary opaque shape `175,895,180,53`; compare after cropping to the inner viewport |
| 9 | 598 × 1300 | Framed Home variant, Play action | Same measured primary shape as reference 8; different title art and lower shelf |
| 10 | 919 × 2048 | Settings grouped rows | Main solid fill sampled as `#1C1C1E`; largest matching fill component `39,299,841,1242`, with a translucent upper edge |
| 11 | 919 × 2048 | Expanded Search filters/results | Search fill `39,113,841,87`; first selected chip `29,233,259,87`; panel fill `19,668,900,424` |

The reference geometry informs different states within shared templates. VEGA retains its requested three grouped phone destinations plus separate Search, actual provider-backed metadata and available actions, and its own branding. It does not bundle these reference images, emulate another service's subscription/store, or invent availability or media flags. When a provider does not return a filter field, that field is not treated as present.

A 393 × 876 logical layout viewport is a useful comparison baseline for the 919 × 2048 captures; it is **not** a measured device density. Compare runtime screenshots at a fixed viewport, insets, platform, theme, font scale, content and playback state before reporting any pixel difference or claiming a match. Source tests and code-based proof do not establish device pixel equality.
