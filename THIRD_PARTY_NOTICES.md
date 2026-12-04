# Third-party notices

This app includes the following third-party components. They are included
unmodified, in the `mediapipe/` folder.

## MediaPipe Tasks Vision 1.3.0

- Package: `@mediapipe/tasks-vision` 1.3.0 (npm)
- Files: `mediapipe/vision_bundle.js`, `mediapipe/wasm/vision_wasm_internal.js`, `mediapipe/wasm/vision_wasm_internal.wasm`
- Copyright: Google LLC
- License: Apache License 2.0, full text in [`mediapipe/LICENSE`](mediapipe/LICENSE)
- Notices for components bundled by MediaPipe: [`mediapipe/NOTICE`](mediapipe/NOTICE)

## MediaPipe Pose Landmarker models

- Files: `mediapipe/models/pose_landmarker_lite.task`, `pose_landmarker_full.task`, `pose_landmarker_heavy.task`
- Copyright: Google LLC
- License: Apache License 2.0, full text in [`mediapipe/LICENSE`](mediapipe/LICENSE)

These files are distributed exactly as published by Google. This app does not
modify them. MediaPipe Tasks attempts to send usage metrics to Google; this app
blocks those requests with a Content-Security-Policy in `index.html`. Images and
video are processed in the browser and are not uploaded.
