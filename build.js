// Expand the development entry point while preserving its single function scope.
const fs = require("node:fs");
const path = require("node:path");
const root = __dirname;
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
new (require("node:vm").Script)(output, { filename: "BokaChoda.jsx" });
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist", "BokaChoda.jsx"), output);
// Remove the retired bundle after the new build succeeds.
const legacyFilename = ["Anime", "Composer", "Pro.jsx"].join("");
fs.rmSync(path.join(root, "dist", legacyFilename), { force: true });
console.log("Built dist/BokaChoda.jsx (single self-contained file)");

// Ship a separate CEP package; keep the ScriptUI bundle as a fallback.
const cepDir = path.join(root, "dist", "cep", "BokaChoda");
fs.mkdirSync(cepDir, { recursive: true });
fs.cpSync(path.join(root, "cep"), cepDir, { recursive: true });
const host = inline(path.join(root, "src", "cep", "main.jsx"), []);
require("acorn").parse(host, { ecmaVersion: 3 });
fs.writeFileSync(path.join(cepDir, "host.jsx"), host);
fs.copyFileSync(path.join(root, "src", "lib", "documentary-data.js"), path.join(cepDir, "documentary-data.js"));
fs.copyFileSync(path.join(root, "src", "lib", "transition-data.js"), path.join(cepDir, "transition-data.js"));
// Reuse the existing illustrative renderer through a browser Canvas adapter.
const previewSource = fs.readFileSync(path.join(root, "src", "ui", "preview.jsx"), "utf8");
const advance = previewSource.slice(0, previewSource.indexOf("// Illustrative ScriptUI"));
const paint = previewSource.slice(previewSource.indexOf("// Shared drawing path"));
fs.writeFileSync(path.join(cepDir, "preview-engine.js"), advance + "\n" + paint);
console.log("Built dist/cep/BokaChoda (HTML panel + ES3 host engine)");
