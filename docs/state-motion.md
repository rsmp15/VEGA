# State accents

The assets in `assets/motion` are original, self-contained Lottie compositions.
They use only vector paths, strokes, and transforms. They do not load fonts,
raster assets, external URLs, or remote Lottie files. Each plays once in one
second, has at most three shape layers, and is under 4 KB.

| State | Accent | Static fallback |
| --- | --- | --- |
| Home setup without a provider | Orbit arrives around the setup icon | Existing package icon |
| Fresh Search with no results or history | A narrow scanner sweeps around the search icon | Existing search icon |
| Default empty Library | Corner marks open around its saved-title icon | Existing bookmark icon |
| Empty Downloads with no active jobs | One ripple expands behind the download icon | Existing download icon |

The static marks remain visible and keep the theme's foreground color. Native
motion loads only in the focused, foreground phone screen and never controls
text, focus, or actions. Going offscreen or backstage ends an in-flight accent.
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
