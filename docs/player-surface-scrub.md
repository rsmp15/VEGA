# Player surface scrubbing

On a phone or tablet, drag left or right across the playable surface. VEGA shows the existing timeline, updating its position and preview, then requests a single seek when the gesture ends. This is relative to the current playback position: a full-width drag spans up to one quarter of short videos or two minutes of longer videos. The separate seekbar remains absolute, and screen readers can use its increment and decrement actions.

Vertical swipes still change brightness on the starting left side or volume on the starting right side. The first clear direction wins; a short or ambiguous drag doesn't scrub. Single tap, stacked skip taps, long-press speed and pinch zoom retain their own paths. A second finger, interrupted gesture, viewport size change, new source or protected overlay cancels the scrub without seeking. TV and remote playback keep their existing controls. The same feature works with seekable local playback; unseekable live playback has no surface scrub. The temporarily shown track doesn't animate independently or capture input while the main controls are hidden.

## Verification

Automated tests exercise the mounted player and authored gesture callbacks with mocked native playback and touch events. The tests cover preview versus release, release during overlay/source changes, normalized relative movement, clamping, paused/local playback, TV/remote guards, accessible timeline steps, and gesture arbitration. The native gesture recognizer, TalkBack/VoiceOver, touch hit-testing, native seek timing and sustained frame rate still need a device smoke test; no network, cast session or paid provider is needed for the automated suite.
