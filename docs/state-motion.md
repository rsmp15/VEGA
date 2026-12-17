# State accents

The assets in `assets/motion` are original, self-contained Lottie compositions.
They use only vector paths, strokes, and transforms. They do not load fonts,
raster assets, external URLs, or remote Lottie files. Each runs once for up to 1.4 seconds,
has at most four shape layers and is under 6 KB.

| State | Accent | Static fallback |
| --- | --- | --- |
| Home setup without a provider | Orbit arrives around the setup icon | Existing package icon |
| Fresh Search with no results or history | A two-part scanner sweeps around the search icon | Existing search icon |
| Default empty Library | Corner marks open and settle around the saved-title icon | Existing bookmark icon |
| Empty Downloads with no active or missing jobs | A pair of ripples and a landing mark frame the download icon | Existing download icon |

The static marks remain visible and keep the theme's foreground color. Native
motion loads only in the focused, foreground phone screen and never controls
text, focus, or actions. Leaving the screen or backgrounding the app ends an in-flight accent.
A centered 116-point stage is part of the layout, not an overlay over controls.
Short screens and larger type compact it to 68 points. Content scrolls rather
than clipping, with room reserved for the floating navigation bar. Search
stays static while the field has focus. Downloads with active or missing
items keep their lists and do not play the empty-screen motion.
TV, Reduce Motion, web, and builds lacking the registered native view keep the
static marks. Search results, playback controls, lists of cards, and the native
splash screen are intentionally unchanged.

Expo SDK 57's Lottie pin is `~7.3.8`; VEGA uses exactly `7.3.8`. The native
view manager registration is guarded before importing the player for the current
screen. `5.8.0-native.4` is a new Expo Updates runtime; rebuild the native binary
rather than sending this bundle to the previous runtime.

Before release, run a device smoke test on Android and iOS, with both system and
in-app Reduce Motion enabled and disabled. Confirm no accent starts on TV and
that leaving a screen or backgrounding it removes the animation. Frame-time
performance on device is not established by the unit tests.
