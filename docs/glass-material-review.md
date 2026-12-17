# VEGA glass: component and route review

This pass keeps VEGA native (React Native on Android, iOS and TV). BitChord's Jetpack Compose buttons use a lightweight translucent fill and rim, reserving Kyant0 Backdrop for selected surfaces. The MIT Liquid Glass UI kit is **React DOM + Tailwind + WebGL2**, not a React Native API. No source from BitChord, shader, WebView, DOM package, or reference artwork was copied.

| Control family | Which reference wins here | VEGA decision |
| --- | --- | --- |
| Icon and primary buttons | BitChord for light rendering; Liquid Glass UI for tactile press | Reusable native Home and Details actions use a short spring, tinted glass, a hairline and a highlight. Search Results and Catalog use the same decorative material on opted-in native icon buttons. Existing action handlers and labels remain. |
| Tab and segmented controls | Liquid Glass UI's traveling selection; BitChord's stationary and low-cost surfaces | Keep the existing icon-only pill and its layout and gestures; theme segments use one traveling, native-driver highlight on phones. Off and Reduce Motion keep stationary semantics; TV focus is unchanged. |
| Settings slider, switches, radio/checkbox controls | Native VEGA semantics | Keep the platform slider or D-pad buttons rather than a canvas control. The Glass intensity slider has four named stops, shows a local draft preview while sliding, and persists on release. Switch, radio, and checkbox implementations are unchanged. |
| Card, badge, field and search | BitChord's lighter materials when useful | Update existing glass header/rail fills; no per-poster, per-list-row, per-badge or per-input live effects. The search field remains native. |
| Menus, popovers, selects, dialogs, accordion and toast | VEGA platform controls | Preserve built-in modality, focus restoration and announcements. No gooey menus, stacked ripple toasts or barrier changes. |
| Page sweep, animated async merges, slide-to-confirm and date reel | No general-purpose winner | Do not add these to navigation, media transport or destructive actions. This keeps playback/list tasks responsive and avoids new gestures on established controls. |

## The 21 registered destinations

All destinations reached inside the existing floating navigation see its new strength profile when the Glass navigation style is selected; not every destination warrants new controls.

| Destination | Change or intentional exclusion |
| --- | --- |
| Home | Spring Watch options, My List and top icon actions on phones; existing provider drawer gains the same light finish. Keep poster lists, source selection and TV actions functional and static. |
| Search | The existing intro tint follows the strength profile. Keep typing, historical suggestions, focus and dense result rows native. |
| SearchResults | Existing glass header and opted-in Back / Search again icon buttons. No blur on provider result shelves or their retry states. |
| ScrollList | Existing glass header with native Back / view-mode controls. Catalog grid, list and retry flows retain their normal controls. |
| Info | Existing Overview rail and the mobile glass back/menu icons. Keep library, follow, episode and destructive actions unchanged in the rail. |
| Webview | Existing toolbar browser actions remain plain, recognizable and touch/focus-safe. Do not style third-party content. |
| WatchList | Glass accents on the three main Search / Sort / Local Content actions in the visible library toolbar. No new effects on editing, selection, delete, collection cells or cards. |
| LocalContent | Keep import, file choice and playback controls unchanged. These can invoke system UI or media permissions. |
| Downloads | The Select shortcut uses a lightweight finish, not a live blur. Keep active tasks, selection actions, progress, missing files and downloads maintenance unchanged. |
| DownloadedDetails | Existing offline title/episode controls and deletion states stay native. |
| Settings | Glass intensity is indexed in Settings search. The landing list rows and menu appearance semantics are unchanged. |
| Appearance | Off / Light / Balanced (default) / Strong, a single local preview, independent existing blur opt-in, and a traveling theme selector. Retains icon chooser, palette chooser, system Reduce Motion and navigation choices. |
| Preferences | Existing switches, user/authorization and network controls stay native. |
| PlayerSettings | Controls and slider behavior are retained. Value announcements are only specialized for the new Glass intensity slider. |
| PlayerControlSettings | Existing layout editor and focus options stay intact. |
| SubTitlesPreferences | No visual changes to caption/contrast controls or subtitle preview. |
| DataManagement | Backup imports, clear cache and destructive confirmations keep established controls. |
| Extensions | Provider drawer material is shared; extension installer and permission dialogs keep native appearance and semantics. |
| FollowedShows | Existing schedule and list actions are unchanged. |
| About | No effect needed on information rows or app update controls. |
| Player | Existing playback overlays, seek, playback recovery, remote and casting controls stay as they were. No backdrop sampling on top of active playback from this pass. |

## Device budget and fallback

Small controls never mount real blur. The dedicated Android preview behind its own capture target and supported dark phone glass tab bar only use optimized Android 12+ blur after opt-in. iOS uses native blur on the explicitly enabled dark surfaces; TV and older Android fall back to a contrast-preserving tint. Off keeps a solid finish and leaves the glass tab bar's shape and route behavior intact. Lighting palettes cannot bypass blur safety. The slider does not update every visible surface during drag; only the preview sees the draft. No device frame-time, TalkBack/VoiceOver or real TV results are claimed until physical or emulated platform checks succeed.
