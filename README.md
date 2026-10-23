# Anime Composer Pro

A dockable ScriptUI automation panel for Adobe After Effects on macOS. The name is a placeholder. This is an ExtendScript panel, with no third-party visual assets.

## Build

Install Node.js, then run from this project:

```sh
cd "/Users/anjalsatyal/CODE/AE PLUGIN"
npm run build
```

No npm dependencies are required. The build expands `src/main.jsx` includes in dependency order into `dist/AnimeComposerPro.jsx`, inside one function scope. Commit the generated distribution alongside source changes. Node build tooling uses modern JavaScript; all shipped panel code uses ES3. The public-domain JSON2 polyfill is vendored from https://github.com/douglascrockford/JSON-js/blob/master/json2.js with its original notice; settings currently store strings and do not require JSON.

## Install

```sh
bash install.sh
```

The installer selects the highest application version with a ScriptUI Panels folder under `/Applications/Adobe After Effects*/`. It replaces only `AnimeComposerPro.jsx`. If copying fails with a permissions error, run `sudo bash install.sh`. Restart After Effects and open **Window > AnimeComposerPro** (some versions display the `.jsx` extension). Drag the panel into a dock.

For development, use **File > Scripts > Run Script File** and select `src/main.jsx`; this opens a floating palette. Keep the source tree together for includes to resolve.

## Scope and verification

Step 1 supplies the scaffold; Step 2 supplies the panel shell; Step 3 supplies text, solid, null and adjustment layer creation. Comp and keyframe actions are intentionally deferred until host testing succeeds. After Effects cannot be run in the development environment, so build success is not proof of host compatibility. See the manual checklist below as features are added.
