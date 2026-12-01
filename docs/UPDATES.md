# Loading updated tools

The CEP panel shows **v1.2.2** in its header and has a **Reload** button. If an already-open older panel has neither, save your work and restart After Effects once. Open **Window → Extensions → EDIT SUITE** (Extensions (Legacy) on some hosts).

Installing files does not replace JavaScript already running in an open panel. Builds now fingerprint every browser asset and identify the host engine separately. On startup the bridge verifies the engine, loading the installed `host.jsx` when it differs. Missing build information or engine-load errors produce a visible error instead of sending actions to stale code.

For later updates, click the selection-refresh icon or return focus to the panel. It checks installed build metadata. If a newer build is present, **Reload** becomes **Update**. Click it after the current action finishes. It reloads the panel without restarting AE or changing project layers. The button blocks reload while host calls are pending.

Reload resets unsaved panel forms. UI-only changes reuse the same engine and preserve its session state. Changing the engine resets its in-memory state, including the latest Undo Organization snapshot; use that restore before loading an engine update if needed. Native AE project Undo history is not deliberately altered by loading scripts.

If a feature still fails, provide the visible panel version, the exact button, the selected layer/item types, and the full footer error. Browser/mocked-host tests cannot establish native rendering or host behavior for every project.

Manual AE check: load the new panel, confirm the visible version, try Reload with no action pending, then test Pre-compose on two animated layers spanning 4–7 and 6–11 seconds. Expect a 7-second source comp at 4–11 in the parent. Test a transition and Organize Project on a duplicate project, and copy any reported error text.
