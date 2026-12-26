# Vera Athena Niva

Athena is a browser-based home voice assistant. The static app includes wake detection, optional local voice matching, speech playback, reminders, a simulated home and optional Home Assistant controls.

## Run locally

Run `python -m http.server 8000 --directory dist` and open http://localhost:8000 in Chrome. Allow microphone access and keep the tab active. Tap the mic and say “Athena” once. Use **Train Athena** to enroll a voice or import a private profile. The speaker filter is experimental and can be fooled by playback or similar voices.

## Deploy

Serve only `dist` over HTTPS. Render static site settings are branch `main`, build command `test -s dist/index.html`, publish directory `dist`. No install or server secrets are required.

## Privacy and limitations

Browser settings, profiles, schedules and history are specific to each origin. A new host needs fresh setup. Keep personal profiles, recordings and access tokens outside the repository. Speech recognition can send audio to the browser vendor. The optional full voice downloads Kokoro model files from Hugging Face. See dist/voices for runtime notices. Use the demo home unless you have configured your own connection. Reminders depend on the page staying open.

## Tests and training

Run `for f in training/*test.cjs; do TZ=Asia/Kolkata node "$f" || exit 1; done` from the project root. Training tools and evaluation results are in training/. The trained models and command library are included. Retraining requires separate input datasets. See training/emotions/README.md and the Python scripts for details.

## Screenshots

[Open Athena](https://vera-athena-niva-avin.onrender.com) and try the demo home without connecting any devices.

| Voice assistant | Demo home | Schedule |
| --- | --- | --- |
| ![Standby screen and voice controls](athena-assistant.jpg) | ![Simulated device categories and home controls](athena-home.jpg) | ![Calendar and upcoming events](athena-schedule.jpg) |
