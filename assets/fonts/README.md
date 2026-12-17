# Vega typography

These are the unmodified static TrueType fonts from the official
[Inter 4.1 release](https://github.com/rsms/inter/releases/tag/v4.1)
(`extras/ttf`). See [the original SIL Open Font License](Inter-OFL-1.1.txt).
No font downloads are needed at runtime.

| Native family | Weight | Used for |
| --- | --- | --- |
| Inter Display | Medium 500, Bold 700 | Feature titles and editorial headlines |
| Inter | Regular 400, Medium 500, Bold 700 | Synopsis, controls, labels, and navigation |

Android embeds each weighted family with Expo’s font config plugin. iOS embeds
the same files and uses their PostScript names. Typography changes require a
native rebuild; a JavaScript-only update on an older binary uses system
fallbacks for faces it does not have. Native text scaling remains enabled.
