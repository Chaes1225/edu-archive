<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

## Impeccable UI design skill

Impeccable is installed in this project at `.agents/skills/impeccable/`. The user wants the AI to use it for all UI design work.

Before any UI design, redesign, or UI edit:

1. Read `.agents/skills/impeccable/SKILL.md` and pick the matching command (`shape`, `critique`, `polish`, `audit`, `clarify`, `typeset`, `layout`, `adapt`, and others).
2. Run `.agents/skills/impeccable/scripts/impeccable.cmd context --target <file-or-route>` once per session, with the project root as the current folder.
3. Read `reference/craft-floor.md` in the same folder before you edit UI code. Read the command's playbook in `reference/` too.
4. After UI edits, run `npx impeccable detect <url-or-file>` and fix or intentionally accept each finding. Report which findings you kept and why.

When reviewing a page or a screenshot, always run Impeccable first. Do not give a review from the image alone:

1. Run `npx impeccable detect <url>` at `1440x900` and `390x844` on the live page.
2. Check the page against `reference/craft-floor.md` (contrast, spacing, type, states, focus rings, copy).
3. Measure real values in the browser (text sizes, gaps, line counts) instead of guessing from the picture.
4. Say in the review what was checked with Impeccable, and which findings were kept on purpose.

The project's V4 brand tokens (teal, cream, coral, DM Sans, Instrument Serif) are the brief. Keep them unless the user asks to change them.

## Current state (keep this note up to date)

- The Impeccable folders `.agents/`, `.codex/`, `.cursor/`, `.opencode/` are local tools only. They are listed in `.gitignore` and are not in Git. Do not commit them.
- `AGENTS.md` and `PRODUCT.md` are tracked in Git. Read both before UI work.
- Auth pages (`/auth/login`, `/auth/sign-up`) use a full-bleed cream-gold split shell on desktop: form on the left, rounded photo panel with a floating tagline and stats card on the right. On mobile and tablet (`< lg`), the shell is a photo hero (slow zoom, staggered headline, latest-study card), then a rising cream sheet that holds the form (`components/auth-shell.tsx`, motion classes in `app/globals.css`, form card flattens via `.auth-mobile-flat`).
- Mobile (`< 768px`) has its own layout: compact single-row header, no top nav row, and a fixed bottom tab bar (`components/mobile-tab-bar.tsx`). Home uses a swipeable hero card rail, 2x2 folder tiles, and 2x2 area tiles. Browse uses a filter bottom sheet (`components/browse-filters.tsx`). Desktop keeps the top nav and wider layouts.
- Admin pages are split into `/admin`, `/admin/reviews`, and `/admin/users`.
- Known open items are listed under "Capabilities and Constraints" in `PRODUCT.md`.
