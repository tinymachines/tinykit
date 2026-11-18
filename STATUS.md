# tinykit status (2026-11-18)
TinyKit, the demo: a whole app on @tinymachines/kit (the zoo, screens, pad, extensions) plus the fleet registry in apps/ (*.yaml and checkout symlinks). This session also owns the kit (tinymachines/kit) and boot (tinymachines/boot).
- Repo: tinymachines/tinykit, branch main, tree clean, in sync with origin/main.
- Live: https://tinykit.tinymachines.ai on kit v0.3.202; launch.tinymachines.ai serves its app pad, whose list rebuilds itself within a minute of a manifest change (tinykit-fleet.timer, kit #96).
- The fleet: 23 of 25 apps live on kit v0.3.202 (2026-11-17, Brad: "equalize the kit across all apps"). AstroStack and HotBits are behind, their pins committed locally and unpushed, because their checks cannot run while /mnt/ursa fails (#13).

## Recent (2026-11-16 to 11-17)
- Kit v0.3.193 to v0.3.202: /screens as cards; TV mode and the TV shell on a Fire Stick; the mesh on the boot line (kit #94 steps 1 and 2); the launcher's live list and smaller names, then its manifest trigger (kit #96); Feynman diagrams (kit #95); the kit's version in every footer; sharing as public short links that open as a large card (kit #85); every press of the theme button changes the look.
- Extensions: ScratchKit; ThemeKit merged (#5 open for the kit side).
- Boot: live at boot.tinymachines.ai; a lost session is noticed and mended; TinyKit's /mesh rides it.

## In flight
- Nothing running. The tinykit, kit and boot trees are clean and pushed.

## Planned / next
- Boot step 3, the spark inlined by the kit's build (#8, kit #94); then real devices.
- Kit #74: read the CSP reports, then enforce.
- AstroStack and HotBits onto v0.3.202 once /mnt/ursa is back (#13).
- Sharing: a head of its own for each plain address; the blurb in the reader's language (#6).

## Blocked on / questions for the owner
- Which TV layout pieces to build (#9); the mesh roles wanted (#7); Feynman step 7 owner (#10).
- The /mnt/ursa drive (#13): an infra matter, not this session's to touch.
- What only a person can check: phones, the TV, real link previews, the Spanish and Japanese (#14).

## Sources
git log and status of tinykit, kit and boot; gh issues; the session's handoff notes (memory handoff-current.md).
