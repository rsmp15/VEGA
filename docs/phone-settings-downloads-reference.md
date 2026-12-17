# Phone Settings and Downloads reference measurements

Coordinates are half-open image-space bounds in the supplied references. App values are normalized to a 390-pt phone; layouts use safe areas and never render a measured device frame or operating-system controls.

| | Download Library (Apple TV reference 7) | Settings (BitChord reference 10) |
|---|---|---|
| Source | 847 × 1525 px; estimated interior x=76–725, y=41–1456 (649 px wide) | 919 × 2048 px (edge-to-edge phone capture) |
| Heading | Visible ink about (123,181)–(369,219). Edit circle (563,176)–(611,225). At 390 pt, a 28-pt heading, 29-pt glyph surface and 44-pt touch targets. | Source shows a compact back button over a scrolled screen. VEGA uses its real search field and a back-to-Home button in the toolbar. |
| Rows | First poster (120,254)–(195,365); next posters top at y≈393, 530, 667. 26-pt outer inset, 83-pt row pitch, 45 × 67-pt posters, 7-pt poster radius, 10-pt poster-to-text gap. | Group body x=38–881; corners ≈31px radius. 16-pt outer inset, 53-pt minimum row pitch, 13-pt group radius. Icon and label start 18 and 54 pt inside the group. |
| Text & separators | Title ink (212,287)–(326,308); metadata (212,316)–(299,333); chevron (673,299)–(685,319); faint horizontal line at y≈378. 16/12-pt text and a hairline inset to the text column. | First icon (80,206)–(125,251); label (165,215)–(347,243); chevron (811,212)–(830,245). Separator rows around y=416, 542, 667, etc. The VEGA group retains scalable 16-pt row labels (normal case). |
| Colors | Black content, muted action circles and low-contrast row separators; themed text remains readable. | Default black canvas and #1C1C1E group; use #F3F3F3 text, #29292B hairlines, and a lighter #8E8E93 chevron for contrast. Custom/off-default VEGA themes keep their own colors. |

## Intentional differences

- Downloads uses its real media, metadata, local-import section, edit/selection, transfer status, and persistent List/Grid choice. The second header button opens the alternative layout, not a new profile screen. No Apple TV content, user avatars or Apple tab controls were included.
- Settings exposes real VEGA screens. No BitChord music, language, wearable, or playback mini-bar was added. VEGA's content-provider controls, DNS dialog, GitHub action, native pickers and underlying settings behavior remain.
- Both screens retain VEGA's navigation, responsive tablet/TV layout, custom palettes and safe areas. Native appearance and pixel equality require a later Android/iOS capture; geometry and route/control tests are offline only.
