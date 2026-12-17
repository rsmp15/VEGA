# Details download sheet

On phones, the existing title action rail exposes **Download** for provider
titles that have source seasons. It opens the current season in a compact
bottom sheet. Local titles and TV retain their established controls.

- The grid shows actual episodes/direct items for that season, not fixed
  placeholders. Movies show wider tiles with actual provider source labels,
  not made-up episode numbers. The episode grid adapts up to six columns and
  keeps touch targets at least
  44 points where space allows, paginates long seasons, and labels existing
  queued, active, paused, and completed entries. Existing entries and the
  **Download List** footer open VEGA's Downloads screen (also when its tab
  is hidden).
- A single preview request in the existing provider download mode discovers
  quality and explicitly supplied audio-language options, if available.
  Audio can be declared by `audioLanguage` / `audioLanguages`, or clearly
  marked audio/dub tags. Subtitle labels and show locale are not audio metadata.
- Tapping a tile resolves that exact episode, then uses the existing local
  download location and queue guards. It will not quietly download a different
  language/quality when an explicitly selected pair is unavailable. DRM and
  unsupported URL types are excluded; Android torrent consent is unchanged.
- Request cancellation on close/title/season change prevents stale work from
  reaching the queue. There is no automatic transfer on opening the panel.
- Tactile native press animation and the sheet transition respect Reduce
  Motion. No gold badges, counters, subscribe ads, or reference artwork are
  included.

Tests use mocked provider results, location permissions and queue handlers.
Device-only checks still include back-gesture/dismiss timing, actual provider
format labels, Android and iOS folder prompts, and screen reader announcements.
