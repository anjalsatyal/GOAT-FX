// Expand the development entry point while preserving its single function scope.
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
const crypto = require("node:crypto");
function inline(file, stack) {
    if (stack.includes(file)) throw new Error("Circular include: " + file);
    const source = fs.readFileSync(file, "utf8");
    return source.replace(/^\s*#include\s+"([^"\r\n]+)"\s*$/gm, function (_, relative) {
        const target = path.resolve(path.dirname(file), relative);
        if (!target.startsWith(path.join(root, "src") + path.sep)) {
            throw new Error("Include outside src: " + target);
        }
        return "\n// Source: " + path.relative(root, target) + "\n" + inline(target, stack.concat(file));
    });
}
const output = inline(path.join(root, "src", "main.jsx"), []);
if (/^\s*#include\b/m.test(output)) throw new Error("Unresolved include");
new (require("node:vm").Script)(output, { filename: "GOAT FX.jsx" });
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist", "GOAT FX.jsx"), output);
// Remove the retired bundle after the new build succeeds.
const legacyFilename = ["Anime", "Composer", "Pro.jsx"].join("");
fs.rmSync(path.join(root, "dist", legacyFilename), { force: true });
console.log("Built dist/GOAT FX.jsx (single self-contained file)");

// Ship a separate CEP package; keep the ScriptUI bundle as a fallback.
const cepDir = path.join(root, "dist", "cep", "GoatFX");
fs.mkdirSync(cepDir, { recursive: true });
fs.cpSync(path.join(root, "cep"), cepDir, { recursive: true });
// Clear the retired workspace assets from incremental builds.
for (const name of ["documentary.js", "documentary-data.js"]) fs.rmSync(path.join(cepDir, name), {force: true});
// Static CSS data keeps exit snapshots styled inside an isolated shadow tree.
fs.writeFileSync(path.join(cepDir,"motion-style-data.js"),"window.GoatFXMotionStyles = " + JSON.stringify(fs.readFileSync(path.join(root,"cep","styles.css"),"utf8")) + ";\n");
// Inline the existing logo for origin-clean Canvas luminance/pixel operations.
const transitionLogo = "data:image/png;base64," + fs.readFileSync(path.join(root, "cep", "assets", "goat-fx-logo-v1.png")).toString("base64");
const transitionUI = fs.readFileSync(path.join(root, "cep", "transitions.js"), "utf8").replace("__GOAT_FX_TRANSITION_LOGO__", transitionLogo);
fs.writeFileSync(path.join(cepDir, "transitions.js"), transitionUI);
const hostTemplate = inline(path.join(root, "src", "cep", "main.jsx"), []);
const fingerprint = crypto.createHash("sha256");
fingerprint.update(fs.readFileSync(path.join(root, "build.js")));
function hashTree(directory) {
    for (const entry of fs.readdirSync(directory, {withFileTypes: true}).sort((a, b) => a.name.localeCompare(b.name))) {
        const file = path.join(directory, entry.name);
        if (entry.isDirectory()) hashTree(file);
        else { fingerprint.update(path.relative(root, file)); fingerprint.update(fs.readFileSync(file)); }
    }
}
hashTree(path.join(root, "cep"));
fingerprint.update(hostTemplate);
for (const relative of ["src/ui/preview.jsx", "src/lib/transition-data.js"]) fingerprint.update(fs.readFileSync(path.join(root, relative)));
const runtimeProbe = process.env.GOAT_FX_RUNTIME_PROBE === "1";
fingerprint.update("runtime-probe:" + runtimeProbe);
const frameExperiment = process.env.GOAT_FX_FRAME_TEST === "1";
fingerprint.update("frame-experiment:" + frameExperiment);
const buildId = fingerprint.digest("hex").slice(0, 16);
const hostId = crypto.createHash("sha256").update(hostTemplate).digest("hex").slice(0, 16);
const manifest = fs.readFileSync(path.join(root, "cep", "CSXS", "manifest.xml"), "utf8");
if (frameExperiment) fs.writeFileSync(path.join(cepDir,"CSXS","manifest.xml"), manifest.replace("</CEFCommandLine>","<Parameter>--disable-frame-rate-limit</Parameter></CEFCommandLine>"));
const version = /ExtensionBundleVersion="([^"]+)"/.exec(manifest)[1];
const host = hostTemplate.replace('"__GOAT_FX_BUILD_ID__"', JSON.stringify(hostId));
fs.writeFileSync(path.join(cepDir, "build-info.js"), "window.GoatFXBuild = " + JSON.stringify({id: buildId, hostId: hostId, version: version, runtimeProbe: runtimeProbe, frameExperiment: frameExperiment}) + ";\n");
const html = fs.readFileSync(path.join(cepDir, "index.html"), "utf8").replace(/(src|href)="([^"?]+\.(?:js|css))(?:\?[^"]*)?"/g, (_, attribute, file) => attribute + '="' + file + '?v=' + buildId + '"');
fs.writeFileSync(path.join(cepDir, "index.html"), html);
require("acorn").parse(host, { ecmaVersion: 3 });
fs.writeFileSync(path.join(cepDir, "host.jsx"), host);
fs.copyFileSync(path.join(root, "src", "lib", "transition-data.js"), path.join(cepDir, "transition-data.js"));
fs.copyFileSync(path.join(root, "src", "lib", "font-pairing-data.js"), path.join(cepDir, "font-pairing-data.js"));
// Reuse the existing illustrative renderer through a browser Canvas adapter.
const previewSource = fs.readFileSync(path.join(root, "src", "ui", "preview.jsx"), "utf8");
const advance = previewSource.slice(0, previewSource.indexOf("// Illustrative ScriptUI"));
const paint = previewSource.slice(previewSource.indexOf("// Shared drawing path"));
fs.writeFileSync(path.join(cepDir, "preview-engine.js"), advance + "\n" + paint);
console.log("Built dist/cep/GoatFX (HTML panel + ES3 host engine)");

// Clean obsolete distribution paths when rebuilding a checkout from before the rename.
const retiredNames = [["EDIT", "SUITE"].join(" "), ["Boka", "Choda"].join("")];
for (const name of retiredNames) {
    fs.rmSync(path.join(root, "dist", name + ".jsx"), { force: true });
}
for (const directory of [["Edit", "Suite"].join(""), retiredNames[1]]) {
    fs.rmSync(path.join(root, "dist", "cep", directory), { recursive: true, force: true });
}
