# Build & Release Guide — Chroma Flow: Grid Connect

## Downloading APK & AAB from GitHub Actions
1. Push to `main` (or trigger **Build Android APK & AAB** manually under the **Actions** tab in GitHub).
2. Open the completed workflow run.
3. Scroll to **Artifacts** and download:
   - `ChromaFlow-apk`: Installable `.apk` for direct Android device testing.
   - `ChromaFlow-aab`: Android App Bundle (`.aab`) for Google Play Console upload.

---

## Configuring Play Store Release Signing
By default, the workflow falls back to debug signing for the `.apk` if release secrets are not configured, so every push builds cleanly.

To sign release builds for Google Play:
1. Generate an upload keystore:
   ```bash
   keytool -genkey -v -keystore release.keystore -alias chromaflow -keyalg RSA -keysize 2048 -validity 10000
   ```
2. Base64-encode `release.keystore`:
   ```bash
   base64 -w 0 release.keystore
   ```
3. Add the following **Repository Secrets** in GitHub (**Settings → Secrets and variables → Actions**):
   - `KEYSTORE_BASE64`: The base64-encoded keystore string
   - `KEYSTORE_PASSWORD`: Keystore password
   - `KEY_ALIAS`: `chromaflow`
   - `KEY_PASSWORD`: Key password
