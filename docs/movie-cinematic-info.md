# Phone movie details

A phone’s Movie Info uses the title’s own artwork full-bleed and transitions into a dark details area. It uses real metadata only. Provider or enriched title artwork has priority. The readable title stays visible while any logo loads and when it is missing or fails. Screen readers always get the title as a heading. The old Info design remains in use for series and TV.

The main button only says **Play** for a single known direct movie source and delegates to the same handler used by its ordinary source row. Multiple or unresolved sources go to the original source controls. Local content goes to the existing local video list. Watchlist, trailers, downloads, metadata, provider and stream selection still use VEGA’s normal flows.

If provider artwork is absent, the focused phone Info route may request only the logo from the [TMDB movie-images endpoint](https://developer.themoviedb.org/reference/movie-images). It uses an already configured key and the known movie ID, or one exact movie result from an IMDb ID. No title search is performed. The result is separate from playback metadata, cached per ID/language, and cancellable. The selected TMDB CDN image is a validated PNG name with sensible geometry; the locale, neutral and English alternatives are ranked in that order. [Settings → About → Credits](https://developer.themoviedb.org/docs/faq) credits TMDB with its unmodified approved mark and required notice. Attribution does not establish commercial licensing.

Offline tests exercise mounted Info and SeasonList entry points, image and language fallback, attribution, and mocked API identity/cancellation without a live key. Native layout, SVG/PNG availability on a real device, and live playback still require a device check.
