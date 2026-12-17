# VEGA native controls and collection review

This pass rebuilds the requested interaction patterns using VEGA's existing native stack. It does not embed a browser or backport the Compose renderer, copy BitChord's integration code, or introduce promotional art, ratings or unsupported controls.

| Surface | What changed | Motion and fallback |
| --- | --- | --- |
| Settings | Inset groups, larger heading, existing search and routes. Shared switches keep the existing native state, haptics and persistence. | A lightweight capsule/thumb transition and press response where supported; no live backdrop read for each switch. TV uses the existing focus paths. |
| Tabs | Inactive Hugeicons outlines; active fill treatment derived from the same free icon geometry. | Existing tab travel is retained; selection remains readable without motion and has no visual label change. These are not the separate Hugeicons Pro Solid assets. |
| Search | Native search input inside a slim glass capsule, plus a separate Clear control. The Exode artboard informed the rim and press feedback. | Short press/focus responses, optional clear-button entry. Glass Off and Reduce Motion use the solid or static variant; TV retains its native input. |
| Home shelves | The whole image is visible in bounded poster frames, and captions can wrap below it without a title background. | Existing press, scroll and player behaviors do not change. Other shared poster usages keep their previous defaults. |
| Collection | Source artwork behind the title, real loaded-item count, real provider labels where available, and compact grid/list actions. | Short press feedback on applicable native actions, no live blur per poster; TV keeps its existing focus and layout behavior. |
| Details downloads | Existing provider, download-location, queue and safety flow behind a compact title action. See [the grid review](details-download-grid.md). | Bottom sheet, numbered episode tiles and source-backed pickers; static with Reduce Motion, existing TV and individual-row downloads retained. |
| Sliders and playback | No styling-stack migration on this branch. The current settings slider and specialized playback timelines retain their behavior. | The supported HeroUI Native compound slider was evaluated separately. VEGA currently uses NativeWind and Tailwind 3; HeroUI Native's documented integration uses Uniwind and Tailwind 4. A separate prototype is not proof that a full production build, all custom themes, TV controls or playback scrubbing are safe to migrate. |

Native installation, launcher and system screen-reader behavior, real provider media transfers, TV remote focus and device frame rates must still be verified on the integrated candidate. Visual previews are fixtures, not native screenshots.
