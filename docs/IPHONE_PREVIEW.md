# Preview on Phone

GOAT FX streams the Mercury Transmit video preview from After Effects 26.5 on Apple silicon to a phone browser on the same Wi-Fi network. The live preview runs locally without a phone app, an internet connection, or a separately installed Node runtime. The Mac hosts a token-protected HTTP session. Use it on a trusted Wi-Fi network.

## Build and install for development

Install the Apple Command Line Tools, Node.js for the build, and the [Adobe Premiere Pro C++ SDK](https://developer.adobe.com/console/servicesandapis/pr). This build was tested with the 27.0 SDK and After Effects 26.5.0. Run from the repository root, substituting your SDK path.

```bash
npm ci
npm run build && bash install-cep.sh
bash native/iphone-preview/transmitter/build-probe.sh "/path/to/Premiere Pro 27.0 C++ SDK"
GOAT_FX_TEST_LIVE=1 bash native/iphone-preview/transmitter/test-probe.sh "/path/to/Premiere Pro 27.0 C++ SDK"
```

Quit After Effects before replacing the native bundle. The bundle filename stays the same across preview updates so an existing installation is replaced.

```bash
sudo /usr/bin/ditto \
  "dist/native/GOAT FX Frame Probe.bundle" \
  "/Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore/GOAT FX Frame Probe.bundle"
```

Open After Effects and enable **Mercury Transmit** and **GOAT FX iPhone Preview** under **After Effects → Settings → Video**. In **Window → Extensions → GOAT FX**, open **Quick Actions → Preview on Phone** and click **Start preview**. Scan the QR code with your phone camera or open the URL in your phone browser. Scrub to send the first frame. Use **Stop preview** to close the session.

## Package for distribution

Build from a clean release checkout. Update both CEP version fields in `cep/CSXS/manifest.xml` for the release. Build the CEP panel and native bundle from the same revision. Distribute the signed CEP ZXP and the signed, notarized native installer together.

### Sign the CEP panel

On macOS, download Adobe’s [ZXPSignCmd for macOS](https://github.com/Adobe-CEP/CEP-Resources/tree/master/ZXPSignCMD/4.1.3/macOS). The tested Adobe binary is Intel and runs on the Apple silicon build Mac through Rosetta. Keep the signing tool and its credentials on the build Mac. Use a ZXP signing identity in the Keychain and a supported RFC 3161 timestamp URL from your signing provider. Keep the extension staging folder free of symlinks and Finder metadata. [Adobe CEP signing guide](https://github.com/Adobe-CEP/Getting-Started-guides/tree/master/Package%20Distribute%20Install) · [Adobe ZXP signing issue notes](https://github.com/Adobe-CEP/CEP-Resources/blob/master/ZXPSignCMD/KnownIssue2024.md)

```bash
release_dir="$PWD/dist/release"
mkdir -p "$release_dir"
cep_stage="$(mktemp -d)"
/usr/bin/ditto --norsrc "dist/cep/GoatFX" "$cep_stage/GoatFX"
find "$cep_stage/GoatFX" -name .DS_Store -type f -delete
find "$cep_stage/GoatFX" -type l -print

zxp_signer="/absolute/path/to/ZXPSignCmd"
zxp_identity="Your CEP signing identity"
zxp_timestamp_url="https://your-signing-provider.example/timestamp"

"$zxp_signer" -sign "$cep_stage/GoatFX" "$release_dir/GOAT FX.zxp" \
  -s "$zxp_identity" -tsa "$zxp_timestamp_url"
"$zxp_signer" -verify "$release_dir/GOAT FX.zxp"
```

The symlink check should print nothing. Make any changes to the staging folder before signing.

### Sign and notarize the native installer

Use **Developer ID Application** for the transmitter bundle and **Developer ID Installer** for the flat installer package. These are Apple signing identities. Signing timestamps and notarization require internet access on the release Mac. [Apple’s certificate and signing requirements](https://developer.apple.com/documentation/security/resolving-common-notarization-issues) · [Apple’s notarization workflow](https://developer.apple.com/documentation/security/customizing-the-notarization-workflow)

```bash
release_dir="$PWD/dist/release"
mkdir -p "$release_dir"
native_bundle="GOAT FX Frame Probe.bundle"
media_core="Library/Application Support/Adobe/Common/Plug-ins/7.0/MediaCore"
native_stage="$(mktemp -d)"
mkdir -p "$native_stage/$media_core"
staged_bundle="$native_stage/$media_core/$native_bundle"
native_pkg="$release_dir/GOAT FX iPhone Preview Native.pkg"
application_identity="Developer ID Application: Your Name (TEAMID)"
installer_identity="Developer ID Installer: Your Name (TEAMID)"

/usr/bin/ditto --norsrc "dist/native/$native_bundle" "$staged_bundle"
/usr/bin/codesign --force --options runtime --timestamp \
  --sign "$application_identity" "$staged_bundle"
/usr/bin/codesign --verify --strict --verbose=2 "$staged_bundle"
native_version="$(/usr/libexec/PlistBuddy -c 'Print CFBundleShortVersionString' "$staged_bundle/Contents/Info.plist")"

COPYFILE_DISABLE=1 /usr/bin/pkgbuild --root "$native_stage" --install-location / \
  --identifier com.goatfx.iphone-preview.transmitter --version "$native_version" \
  --ownership recommended --sign "$installer_identity" --timestamp "$native_pkg"
/usr/sbin/pkgutil --check-signature "$native_pkg"
```

Store notary credentials once. The command prompts for the app-specific password.

```bash
xcrun notarytool store-credentials "GOAT FX Notary" \
  --apple-id "your-apple-id@example.com" --team-id "TEAMID"
xcrun notarytool submit "$native_pkg" --keychain-profile "GOAT FX Notary" --wait
```

After the submission reports **Accepted**, staple and validate the ticket. If the submission is rejected, run `xcrun notarytool log <submission-id> --keychain-profile "GOAT FX Notary"` and correct the reported issue before rebuilding.

```bash
xcrun stapler staple "$native_pkg"
xcrun stapler validate "$native_pkg"
spctl --assess --type install --verbose=4 "$native_pkg"
```

## Install and test the release

1. On a clean Apple silicon Mac with After Effects 26.5, close After Effects. Use an account without a development copy of GOAT FX in its user CEP folder. Keep CEP debug mode disabled for this test.
2. Install the signed ZXP using Adobe’s Unified Plugin Installer Agent from Creative Cloud desktop. Use the path below if it matches the Creative Cloud installation on the test Mac. [Adobe’s UPIA install instructions](https://helpx.adobe.com/creative-cloud/apps/integration-with-other-apps/manage-plugins/install-plugins-using-upia-tool.html)

   ```bash
   upia="/Library/Application Support/Adobe/Adobe Desktop Common/RemoteComponents/UPI/UnifiedPluginInstallerAgent/UnifiedPluginInstallerAgent.app/Contents/macOS/UnifiedPluginInstallerAgent"
   "$upia" --install "/absolute/path/to/GOAT FX.zxp"
   ```

3. Open **GOAT FX iPhone Preview Native.pkg** in Finder and complete the macOS Installer prompts. Launch AE, enable the video device, and open the GOAT FX CEP panel.
4. Scan the QR code from an iPhone on the same Wi-Fi. Verify scrubbing, playback, portrait and landscape orientation, a resolution or quality change, lock and unlock, and **Stop preview**. For the offline check, keep the local Wi-Fi connected and disconnect its internet uplink. Verify a new preview session still pairs and streams.
5. Play a comp with a visible frame counter. Film the Mac and iPhone together. Count distinct counter values shown on the iPhone over a timed interval for displayed FPS. For delay, compare when the same counter value appears on each display in the recording.

The development build has been verified in AE 26.5 on Apple silicon and Safari on a physical iPhone. The package layout and local ZXP signing workflow can be tested without production certificates. Repeat the full clean-install checklist on production-signed artifacts before distributing them.
