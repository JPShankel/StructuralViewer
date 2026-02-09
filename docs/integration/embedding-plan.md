# Viewer 2.0 Embedding Plan (Hedral-UI-React)

## Goal
Prepare Hedral Viewer 2.0 to be cleanly embedded inside `Hedral-UI-React` with a stable, minimal API surface, a host-driven hydration workflow, and a git submodule layout.

## 1) Define a minimal public API surface
- Keep `src/index.ts` as the only public entry.
- Export only what the host needs: `HedralViewer`, `createHedralViewerBridge`, `HedralViewerBridge` types, `LeftSidebar` (optional), and core contexts/hooks if needed.
- Ensure embedded defaults are stable: `mode="embedded"` + `autoHydrate={false}`.

## 2) Harden embedded layout assumptions
- In `embedded-shell.tsx`, keep `rootHeight="100%"` and remove any dependency on `100vh`.
- Ensure no global styles or `document.body` styling is required in embedded mode.
- Document the one host requirement: parent must provide explicit height.

## 3) Formalize the host ↔ viewer contract
- Treat `HedralViewerBridge` as the only communication channel.
- Keep hydration flow host-driven (`bridge.input.hydrate`), not auto.
- Add a lightweight “ready” or “ping” capability if the host needs lifecycle signals.

## 4) Submodule-based package shape
- Add `Hedral-Viewer` as a git submodule inside the `Hedral-UI-React` repo at `C:\hedral\code\Hedral-StandAlone\Hedral-UI-React\external\Hedral-Viewer`.
- Consume the viewer via a workspace/local package reference that points at the submodule build output.
- Ensure library build works (ESM + CJS/UMD as required by host build system).
- Mark all external dependencies as `peerDependencies` (React, Three, R3F, Zustand) to avoid duplication in host.
- Keep package export map simple: `.` points to `src/index.ts` build outputs.

## 5) Optional composability for custom host layouts
- Keep `ShellLayout`, `PanelWorkspace`, and sidebars as internal by default.
- If Hedral-UI-React needs custom placement, consider exporting a secondary entry (e.g. `@hedral/viewer/internal`) with explicit disclaimer. This avoids breaking the primary API.

## 6) Integration skeleton in Hedral-UI-React
- Add a wrapper component in `Hedral-UI-React` that:
  - Instantiates a bridge once.
  - Renders `<HedralViewer mode="embedded" bridge={bridge} />`.
  - Drives hydration via bridge when host selects a project/db.
- Provide a consistent host container size (`height: 100%` on parent chain).
## 6a) Submodule wiring steps
- Add the submodule path to the host repo and point `package.json` at `C:\hedral\code\Hedral-StandAlone\Hedral-UI-React\external\Hedral-Viewer` (workspace or file reference).
- Ensure the host build/test scripts reference the viewer build output from the submodule path.

## 7) Testing & validation
- Create a dev harness in Viewer 2.0 for embedded mode to simulate host.
- Add a basic integration check in Hedral-UI-React: render, hydrate via bridge, verify viewport updates.
- Validate no duplicate React/Three installs and no style leakage.
