# Phone movie details

A phone’s Movie Info uses the title’s own artwork full-bleed and transitions into a dark details area. It uses real metadata only. Provider or enriched title artwork has priority. The readable title stays visible while any logo loads and when it is missing or fails. Screen readers always get the title as a heading. The old Info design remains in use for series and TV.

The main button only says **Play** for a single known direct movie source and delegates to the same handler used by its ordinary source row. Multiple or unresolved sources go to the original source controls. Local content goes to the existing local video list. Watchlist, trailers, downloads, metadata, provider and stream selection still use VEGA’s normal flows.

If provider artwork is absent, the focused phone Info route may request only the logo from the [TMDB movie-images endpoint](https://developer.themoviedb.org/reference/movie-images). It uses an already configured key and the known movie ID, or one exact movie result from an IMDb ID. No title search is performed. The result is separate from playback metadata, cached per ID/language, and cancellable. The selected TMDB CDN image is a validated PNG name with sensible geometry; the locale, neutral and English alternatives are ranked in that order. [Settings → About → Credits](https://developer.themoviedb.org/docs/faq) credits TMDB with its unmodified approved mark and required notice. Attribution does not establish commercial licensing.

Offline tests exercise mounted Info and SeasonList entry points, image and language fallback, attribution, and mocked API identity/cancellation without a live key. Native layout, SVG/PNG availability on a real device, and live playback still require a device check.

The phone layout places the title and real category labels over the lower edge of the artwork. Play or Choose source sits beside the persistent library control, followed by a compact synopsis (with a separate More/Less target on longer text), release year, runtime and numeric rating when provided. Changing titles collapses the synopsis. No award, format, audio or accessibility badges are inferred from the artwork.

A Trailers rail appears only when existing provider or enhanced title metadata contains a valid public trailer; selecting a card opens it explicitly and duplicate YouTube references appear once. The original sources list and download/follow tools are available immediately below that rail. Cast and About use fields already present in the title record; no other metadata request runs to populate these sections. Local videos keep their device list, and About actions route to the established Explore, title search and provider page.

The safe-area toolbar retains Back and More options and adds the native share sheet for the title/year and optional public IMDb page. It never includes watch-source URLs or local file paths.
