# Turkey Clock — widget

## Files

- `widget/TurkeyClockWidget.swift` — WidgetKit extension (Swift + SwiftUI).
  Small + Medium families. Shows Turkey (Europe/Istanbul) time from the
  device clock; no app group or shared data needed. Timeline has one entry
  per minute for the next 6 hours — iOS widgets cannot tick every second.
- `widget/Info.plist` — extension Info.plist (`com.apple.widgetkit-extension`).
- `scripts/add-widget-extension.js` — build-time script. `npx cap add ios`
  regenerates `ios/` fresh on every build, so this script creates the
  widget extension target in the generated Xcode project after
  `cap add ios` / `cap sync ios` and before `xcodebuild`. Uses the
  `xcode` npm package (devDependency). Idempotent — exits 0 if the
  target already exists. Run by the `ios-unsigned-clock` Codemagic
  workflow; do not run it by hand against a project you care about
  without a backup (it rewrites `project.pbxproj`).

## After the build

The widget rides inside the IPA (`App.app/PlugIns/TurkeyClockWidget.appex`).
Install via AltStore (it re-signs the whole bundle, including the
extension), then long-press the home screen → Edit → Add Widget →
Turkey Clock → pick Small or Medium.
