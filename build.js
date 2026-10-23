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
new (require("node:vm").Script)(output, { filename: "AnimeComposerPro.jsx" });
fs.mkdirSync(path.join(root, "dist"), { recursive: true });
fs.writeFileSync(path.join(root, "dist", "AnimeComposerPro.jsx"), output);
console.log("Built dist/AnimeComposerPro.jsx (single self-contained file)");
