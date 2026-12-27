# Android APK target and release plan

## Product target
TukangKit's primary delivery target is an installable Android APK. The browser build remains useful as a development preview and fallback, but it is not the final product target.

## Technical direction
- Preserve the current web editor as the initial compatibility baseline.
- Evaluate a Capacitor-based Android wrapper first because it can reuse the web editor while providing a practical path to Android packaging.
- Keep the editor responsive and touch-first: large hit targets, pinch zoom, pan, drag handles, safe-area handling, portrait/landscape support, and no hover-only essential actions.
- Keep drawing and project editing local-first where practical. The app must remain usable without paid API keys or subscriptions.
- Avoid introducing a second native UI implementation unless testing proves a specific performance or device capability requires it.
- Use Android Studio/Gradle build tooling in CI or a suitable build environment; do not require the user to operate a PC for routine development checks.

## APK acceptance gates
1. App installs and launches on supported Android versions.
2. Project creation, save, reopen, export/import, and legacy project compatibility work.
3. 2D editor touch interactions work: draw, select, move, resize, rotate, delete, undo/redo, zoom and pan.
4. 2D and 3D views remain synchronized for supported assets.
5. Landscape full-screen editor and portrait navigation both work without clipped controls.
6. Back navigation, app pause/resume, keyboard display, and safe areas behave correctly.
7. No paid service, API key, or subscription is required for core drawing and editing.
8. APK is signed for release only after package identity, versioning, permissions, privacy disclosures, and release checks are approved.

## Security and release safeguards
- Keep signing keys and passwords out of Git and chat.
- Request only necessary Android permissions.
- Do not enable camera, file, location, or network access unless a feature requires it and the permission is explained.
- Produce a debug APK for internal testing before any Play Store release build.
- Do not publish or distribute a production APK without the user's explicit approval.
