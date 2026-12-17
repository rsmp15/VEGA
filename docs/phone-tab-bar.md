# Phone bottom navigation

When the Glass Tab Bar preference is on, supported phone layouts put Home, Library (watchlist), and Downloads in one glass capsule. Search has its own round button alongside it. The buttons are icon-only with screen-reader names. If Downloads is hidden, the same layout becomes two plus Search; Downloads remains available through the existing Settings and notification routes.

Settings is still the same stack. In split phone mode, its gear appears in the Home header, including before the first provider is added. The normal Material bar and tablet/TV rail still carry their Settings destination. Search taps use the original cancellable tab navigation, and only the capsule owns the established pan/tap gesture. No group destination looks selected while Search or Settings is active. Existing safe-area, appearance, keyboard, subpage visibility and reduced-motion preferences still apply.

Offline tests cover navigation and state with mocked gestures and native boundaries. No device build or visual verification on physical hardware is required to run those tests.
