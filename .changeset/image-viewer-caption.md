---
"@hjmds/react": minor
"@hjmds/react-native": minor
---

ImageViewer: `items[].caption` replaces the line under the photo, and `null` draws none while the name stays for a screen reader. `onIndexChange` is called once with the photo the viewer starts at, each time it opens or gets other photos, and then only when the photo changes; Native repeated it after renders and Web never told the start.
