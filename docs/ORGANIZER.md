# Organize Project

Open **Quick Actions → Organize Project** in the CEP panel. This works on the Project panel, even with no active composition.

1. Keep **Loose items only** to sort top-level items while preserving every existing folder and its contents.
2. Review **Main compositions**. Suggestions are comps not used inside other comps; they are not guaranteed final outputs. Checked comps go to `01 Main Comps`; other comps go to `02 Precomps` when included in scope.
3. **Entire project** also considers nested items. All existing folders start checked under **Protected folders**. Uncheck only folders whose contents you want sorted. A protected ancestor protects all its descendants, including unchecked child folders. This preserves plugin folders such as Copy Pasta without relying on their names.
4. Click **Review organization**. Read the destination counts and expand **Review every move** to see each item's original and proposed folder. No changes happen during review.
5. Click **Organize N items**. Project changes after review invalidate the plan; review again if requested.

The structure is `01 Main Comps`, `02 Precomps`, `03 Assets` (Video, Audio, Images, Design Files, Data & Other), `04 Solids`, and `99 Missing Media`. Only needed folders are created. Classification uses AE source information and extensions for design/data formats. Image sequences remain video when AE treats them as moving footage. Missing sources/placeholders are separated; they are not relinked.

Existing folders are never renamed or deleted by organization. Matching folder names are preserved; EDIT SUITE creates its own suffixed folder when needed and shows that destination in the preview. Repeat runs reuse EDIT SUITE's marked folders. Item names, disk files, layers, effects and render queue settings are not changed. Unused assets are retained.

## Undo

- Immediately after organization, **Edit → Undo / Cmd+Z** reverses the whole operation as one AE undo group.
- **Quick Actions → Undo Organization** restores the folder locations from the latest successful organization in this host session. Later text, keyframe and name edits remain. This snapshot is not saved into the project and is unavailable after restarting/reloading the host.
- Deleted items, missing original folders and items manually moved elsewhere are skipped and reported. Items already back in their original folders are left there. Only empty folders created by that specific operation are removed; new content in those folders is preserved.
- A later successful organization replaces the previous restore snapshot. A failed organization attempts rollback; if rollback fails, use native Edit → Undo as reported by the panel.

## Native AE verification

Automated tests use mocked AE; test this first on a duplicate project:

1. Include loose comps/media, an existing custom folder and a Copy Pasta folder with nested assets. Review and organize in default mode; all nested assets should stay in place.
2. Try Entire project while protecting Copy Pasta and unprotecting a custom folder. Only eligible items should move. No existing folder should be deleted.
3. Use Cmd+Z immediately. Check the complete original hierarchy returns; redo and inspect it again.
4. Organize, edit a text layer/keyframe, import another asset, then use Undo Organization. Original folder locations should return and later creative edits/imports should remain.
5. Test same-named destination folders and repeat runs. Check the reviewed destinations match the actual locations and no duplicate folder sets appear.
