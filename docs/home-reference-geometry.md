# Portrait Home reference geometry

Raw coordinates are left/top origin; JSX uses logical phone dimensions and the active provider's real assets. Source indices refer to the eleven supplied reference images.

| References | Raw measurements and interpretation |
| --- | --- |
| 3, 5, 6: 919 × 2048 | Shared Home template. The artwork comes from the top edge and meets the first shelf at y≈1567. The upper lockup begins x≈49/y≈89. The opaque primary CTA is x191/y1274, 394 × 114; the neighboring round action occupies x≈613–729 on the same line. Indicators center at y≈1517. The heading begins y≈1623; shelf artwork appears at y≈1700 with an approximately 234px first-card width. Title sizes and line count differ per asset; they are not three screens. |
| 8, 9: 598 × 1300 | Framed promos, not whole viewport measurements. Rounded visible handset occupies roughly x57–539 at mid-height and y240–1234; exclude media copy and bezel. Both primary controls are x175/y895, 180 × 53. Shelf heading starts around y1040; the promo is further cropped through the lower cards. Used as artwork-cover/centered controls evidence, not a basis for copying Store or streaming-provider features. |
| 2: 828 × 407 | Tab capsule near x42–646 and Search near x662–786, both y242–364. At width 393 this is an approximately 20dp side inset, 58dp ring diameter and 8dp gap. Sample's fourth icon and music strip are excluded; VEGA keeps its requested 3+1 structure (2+1 when Downloads is hidden). |

VEGA's portrait hero uses ~76.5% of the viewport, preserving at least 120dp after it; CTA and dots are anchored within the art. The width cap, wrapped actions and flexible title protect smaller phones and enlarged text. Series/movie hero states share the same structure. A supplied logo is contained and falls back to the actual title text. Type and genre come from the provider only. Cover artwork and native typography are VEGA's, not copied assets. Watch options still opens the title's real Info flow. The round Add/Saved action opens the existing collection chooser; no implicit removal. The portrait default is active only when the preference was never set; there is no data migration, and explicit OFF is respected.

A real Continue Watching or first provider shelf immediately follows the feature. The category browser remains available immediately after the first provider shelf. Only the first portrait provider shelf uses ~25.5% viewport-width base posters; its chevron still opens the same collection. Other shelves, TV, tablet and landscape retain their original composition. Tab clearance accounts for the measured 58dp split row without changing the old bar's label/TV/tablet/flat paths.

Geometry and actions are tested in source-driven React renders; this is not a device pixel-diff or native build.
