# Compatibility entry only

The current app lives at the repository root. `index.html` forwards older /public/ bookmarks to it. Do not put another copy of the app here. `sw.js` retires an older worker scoped to this folder without deleting caches or IndexedDB.

The verified upgrade is from the root v2.03 app. An older /public prototype used different state stores; those stores are not deleted, but automatic conversion from that prototype is not part of this release.
