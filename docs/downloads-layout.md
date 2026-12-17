# Downloads layout

Downloads supports **List** (the default on phones and tablets) and **Grid** (the existing TV default). The choice is saved locally. Both layouts show completed downloads grouped by title, with imported local videos in a separate section. List uses compact artwork thumbnails, real metadata or file counts, and a trailing disclosure or selection mark. On phones, Grid uses three rounded, closely spaced portraits per row; a subtle shadow is clipped inside each artwork image. There are no visible titles under mobile Grid cards; screen readers still get the title and caption. TV keeps its existing grid cards. Captions do not claim a count of episodes if the download does not identify them.

The edit button and long press use the existing selection flow. Opening a title still navigates to its existing Downloads details screen. Active and missing jobs remain in their transfer rows, outside the saved-library layout choice, so transfer controls and progress are unchanged. Existing Downloads entry points, including hidden-tab routing, are unchanged.

The design follows BitChord’s device-library list/grid behavior and the compact artwork list in the supplied Apple TV reference. No artwork, branding, assets or music functionality were copied. The new controls use existing VEGA Hugeicons, focus behavior and theme colors. Switching layouts is immediate, with no added entrance animation.

Tests exercise the Downloads route with offline fixtures and mock navigation/transfer boundaries; they do not install an app, access device storage or perform an actual transfer. Test platform focus and touch behavior on-device before release.
