# VEGA interface review

The route registry is in `src/App.tsx`. Paths below are relative to `src/` and omit the .tsx suffix. Repeated destinations use a single implementation. Each entry describes source and automated checks, with native acceptance still open on every row. Visual fixtures use fictional media. They cannot verify touch targets, text layout, focus, playback or platform services.

| Route or state | Source | Review and evidence |
| --- | --- | --- |
| TabStack, HomeStack, SearchStack, WatchListStack, DownloadsStack, SettingsStack | components/navigation/StreamingTabBar, GlassTabBarItem, AnimatedTabIcon | 07 · Compact dual-weight glyphs and tint on the existing pill. Motion follows the selection and honors Reduce Motion. animatedTabIcon, tvTabNavigation |
| Home | screens/home/Home, components/Hero, Slider, MediaPosterCard | 07 · Lower feature height on tall phones, tighter shelves and caption spacing, adaptive ratios. cinemaHeroHeight, heroMetadataStaleTime |
| Search | screens/Search, components/search/SearchHistory | 07 · Removable history chips on touch screens, TV row graph retained. Poster, failure fallback and type labels. searchHistoryChips, tvSearchFieldFocus |
| SearchResults | screens/SearchResults, components/Slider | 07 · Smaller query header and shelves. searchResultsProviders covers retries and empty providers |
| ScrollList in Home and Search | screens/ScrollList | 07 · Grid/list header, retry target, empty and error panels. cinemaCatalogGrid verifies sizing only |
| Info from all five stacks | screens/home/Info, home/components/ContentOverview, InfoSkeleton, story, components/EpisodeRowContent | 07 · Rating contrast, story headings, overview spacing, back target on skeleton and episode hierarchy. contentOverviewActions, episodeRowContent, synopsisExpansion |
| Webview from Home and Search | screens/WebView | 07 · Bounded toolbar, readable fallback, external content untouched. Source review only for UI |
| WatchList, history, collections | screens/Library, components/library | 08 · Collection tabs, selection and history shelf. libraryCollections and librarySearch |
| LocalContent and import | screens/LocalContent, components/local-content | 08 · Import choices, metadata picker, resume card. localContentImport, localEpisodeList |
| Downloads from tabs and Settings | screens/downloads/Downloads | 08 · Grouped cards, queue status and accessible progress. downloadsLocalContent, downloadsMaintenance, downloadProgressBar |
| DownloadedDetails | screens/downloads/DownloadedDetails, downloads/components | 08 · Shared hero, synopsis, episode contrast and unavailable state. downloadedEpisodeSelection, downloadedTitleValidation |
| Settings | screens/settings/Settings and Settings.ios | 09 · Search and grouped rows on Android and iOS. settingsPage, settingsSearch |
| Appearance | screens/settings/Appearance | 09 · Adaptive heading, grouped controls and existing palette selection. LauncherIconPicker, settingsStorage |
| Preferences | screens/settings/Preference | 09 · Adaptive title, switches and section rhythm. settingsSearch, settingsStorage |
| PlayerSettings | screens/settings/PlayerSettings | 09 · Title, setting rows and searchable player preferences. settingsSearch |
| PlayerControlSettings | screens/settings/PlayerControlSettings | 09 · Header, arrangement hints and control editor type. PlayerControlSettings, PlayerControlEditor |
| SubTitlesPreferences | screens/settings/SubtitleSettings | 09 · Preference title and dialog hierarchy. Saved subtitle swatches retained. savedSubtitles |
| DataManagement | screens/settings/DataManagement | 09 · Section grouping and title wrapping. backup |
| Extensions and provider management | screens/settings/Extensions | 09 · Source headings, cards and provider drawer. Extensions and ProviderCard |
| FollowedShows | screens/settings/FollowedShows | 09 · Stronger row titles, smaller top gap. swipeToUnfollow |
| About | screens/settings/About | 09 · Adaptive heading and palette-aware star accent. Source review |
| Startup, provider setup, recovery and dialogs | App, components/Touturial, GlobalErrorBoundary, ErrorBoundary, AppDialog | 09 · Source setup, reduced motion, startup recovery, error hierarchy and shared dialog spacing. startupRecovery, MaterialDialogSurface |
| Player, controls, overlays, remote playback | screens/home/Player, components/media-console, player, remote-player | Pending |

## Native acceptance still required

- Check dark, light, ambient and custom seeds, increased type, narrow screens, landscape, and complex scripts. Inspect contrast over bright and dark art.
- On Android TV and tvOS where supported, test remote navigation, Back, restoring focus after removal or modal dismissal, and long lists. On phones, test VoiceOver, TalkBack and system Reduce Motion.
- Exercise fresh launch, permissions, missing providers, offline/error states, local and downloaded media, queue handover, casts and recovery on real devices. Rebuild for fonts and expo-network.
- iOS resolves native .ios files where present. Downloads can enter through Settings depending on the tab preference. DisableProviders is commented out in the registry. There is no dedicated channel directory or profile destination.
