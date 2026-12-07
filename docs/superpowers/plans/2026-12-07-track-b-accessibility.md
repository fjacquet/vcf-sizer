# Track B: Accessibility Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** A keyboard-only or screen-reader user can complete the three-step wizard, edit domains, read results and export.

**Architecture:** Fix the shared components first (`NumberSliderInput`, `ConfirmationDialog`, `DomainTabStrip`, `WizardStepper`, `WarningBanner`), then the form sections and result tables. Native HTML wherever it exists (`<dialog>`, `<fieldset>`, `<caption>`, real `<button>`); ARIA only for the tab pattern. One pure helper (`nextTabIndex`) carries the only logic worth a unit test.

**Tech Stack:** Vue 3 (`useId`, needs >= 3.5: verify in `package.json`), Tailwind 4, Vitest (node env, no DOM).

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md` (Track B). Plan 3 of 3. Independent of Track C: touches only components, CSS and one util. Branch from `main` after PR #186 merges (Task 4 touches `App.vue` and the `url.dismiss` key from that PR).

## Global Constraints

- New or changed user-visible strings (accessible names, captions, status text) exist in all 4 locale files `src/i18n/locales/{en,fr,de,it}.json`; insert text, do not re-serialise the JSON (re-serialising rewrites unrelated `é` escapes).
- No new dependency. No visual redesign: keep existing Tailwind look; only add focus rings, captions (visually hidden), and semantics.
- Tests run in a node environment (no DOM). Component behaviour is verified in a real browser (Playwright accessibility snapshot + keyboard run) at the end of each task, and the observation is written into the commit body.
- Commits: conventional, end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`, via `git commit -F <file>`. Do not stage `CLAUDE.md` or `.serena/project.yml`. Do not merge PRs.
- Guide for the patterns: retrieve with `npx -y modern-web-guidance@latest search "<query>" --skill-version 2026_11_16-268fb9ea` then `retrieve <id>` before each task (queries: "modal dialog", "tabs keyboard", "form labels", "focus visible", "data table caption"); end the PR description with a "Modern Web Guidance" section crediting the guides actually applied.

## Review Focus

- Keyboard only, no mouse: reach every control in all 3 steps, open/confirm/cancel the topology dialog, rename/copy/delete a domain, switch domain tabs, run an export. Focus never lost or trapped after a dialog closes.
- Screen reader names: every input, every toggle button group (state announced), every table (caption), the chart (text alternative with the numbers).
- Escape closes the dialog and returns focus to the control that opened it.
- Deleting the active tab keeps a valid selection and a focusable tab.
- Warnings are announced once, not re-announced on every recompute (no `role="alert"` on static content).

---

### Task 1: Labels and form groups

**Files:**
- Modify: `src/components/shared/NumberSliderInput.vue`, `src/components/input/{HostSpecsForm,ManagementDomainSection,StorageConfigForm,WorkloadProfileForm,MgmtValidatedSolutions,MgmtOptionalAppliances}.vue`, locale files if any new accessible name is needed

- [ ] **Step 1: Baseline.** Start the dev server, open Step 2 and 3, take a Playwright accessibility snapshot. Record in the commit body which controls have no accessible name (expected: the number input, the range input, and every button group whose `<label>` wraps nothing).
- [ ] **Step 2: `NumberSliderInput`.** Generate `const id = useId()`; `<label :for="id + '-n'">` on the number input; the range input gets `:id="id + '-r'"` and `aria-labelledby` pointing at the label element's id, so both controls are named by the same visible text.
- [ ] **Step 3: Button groups.** Every `<label>` that today captions a row of buttons (architecture, storage type, deployment mode, profile in `ManagementDomainSection`; storage type in `StorageConfigForm`; deployment in `DeploymentModelSelector`) becomes `<fieldset>` + `<legend>` with the same classes; each option button gets `:aria-pressed="selected"` (these are toggle buttons, not radios; the existing `aria-label` on disabled options stays). Selects and single inputs keep a real `<label for>` with `useId`.
- [ ] **Step 4: Verify.** `npx vue-tsc --noEmit`, `npm test`, `npm run lint`. Re-run the Playwright snapshot: zero unnamed inputs/buttons in steps 2 and 3; tab through step 2 with the keyboard only and confirm every control is reached.
- [ ] **Step 5: Commit** `fix(a11y): name every form control and group toggle buttons`.

### Task 2: Domain tabs (tab pattern, keyboard rename)

**Files:**
- Create: `src/utils/tabNav.ts`, `src/utils/tabNav.test.ts`
- Modify: `src/components/shared/DomainTabStrip.vue`, the component that renders the active domain panel (find with `grep -rn "DomainTabStrip" src`), locale files (`domain.renameHint`, `domain.tablistLabel`)

**Interfaces:**
- Produces: `nextTabIndex(current: number, count: number, key: string): number` returns the index to focus for `ArrowRight`, `ArrowLeft`, `Home`, `End` (wrapping for arrows) and `current` for any other key. `count` of 0 returns 0.

- [ ] **Step 1: Write failing tests** in `tabNav.test.ts`: ArrowRight from last wraps to 0; ArrowLeft from 0 wraps to count-1; Home -> 0; End -> count-1; `'a'` -> current; count 1 always 0.
- [ ] **Step 2: Run** `npx vitest run src/utils/tabNav.test.ts`. Expected: FAIL (module missing).
- [ ] **Step 3: Implement** `nextTabIndex`. Run again. Expected: PASS.
- [ ] **Step 4: Rebuild the strip.** Container `role="tablist"` with `aria-label` (`domain.tablistLabel`). Each domain: a wrapper `div` holding a `<button role="tab" :id :aria-selected :aria-controls :tabindex="active ? 0 : -1">` for the name, and the copy/delete buttons as siblings of that tab button (interactive elements must not be nested inside `role="tab"`). Arrow/Home/End keys on a tab move focus and selection via `nextTabIndex`. `F2` on a focused tab starts rename (double-click remains); rename input gets `aria-label` and Escape/Enter return focus to the tab. The panel gets `role="tabpanel"`, `:aria-labelledby` the active tab id, and matching `id` (the tab's `aria-controls`). Removing a domain re-focuses the new active tab.
- [ ] **Step 5: Verify.** `npm test`, `vue-tsc`, `lint`. Browser: Tab lands on the active tab only, arrows move, F2 renames, copy/delete reachable by Tab, snapshot shows tablist/tab/tabpanel with correct selected state.
- [ ] **Step 6: Commit** `feat(a11y): tab pattern with keyboard support for workload domains`.

### Task 3: Native dialog for confirmations

**Files:**
- Modify: `src/components/shared/ConfirmationDialog.vue`, `src/components/shared/DomainTabStrip.vue` (replace `window.confirm`), `src/components/shared/TopologySelector.vue` (props unchanged), locale files (`domain.deleteTitle`, `domain.deleteCta` if missing)

- [ ] **Step 1: Rewrite `ConfirmationDialog`** with `<dialog>` and a template ref: a `watch(() => props.visible)` calls `showModal()` / `close()`; `@close` and `@cancel` (Escape) emit `cancel`; a click on the backdrop (`@click.self`) emits `cancel`; `aria-labelledby` points at the title. Remove the Teleport, `role="dialog"`, `aria-modal`, and the manual Escape handler (the browser provides focus trapping, inert background and focus restore). Same props and emits, so `TopologySelector` needs no change.
- [ ] **Step 2: Replace `window.confirm`** in `DomainTabStrip.requestDelete` with a `ConfirmationDialog` instance driven by a `pendingDeleteId` ref (title/message from `domain.*` keys).
- [ ] **Step 3: Verify.** `vue-tsc`, `lint`, `npm test`. Browser: open topology change dialog by keyboard, Tab stays inside, Escape closes and focus returns to the button that opened it; delete a configured domain via keyboard: same.
- [ ] **Step 4: Commit** `feat(a11y): native dialog for confirmations, drop window.confirm`.

### Task 4: Focus rings, stepper, live regions

**Files:**
- Modify: `src/style.css` (or the Tailwind entry CSS; find with `grep -rn "@import \"tailwindcss\"" src`), the 12 components using `focus:outline-none` (`grep -rn "focus:outline-none" src/components`), `src/components/shared/WizardStepper.vue`, `src/components/shared/WarningBanner.vue`, `src/App.vue`, `src/components/results/{DomainResultCard,AggregateTotalsCard}.vue`

- [ ] **Step 1: Focus ring.** Global rule `:focus-visible { outline: 2px solid <blue-500>; outline-offset: 2px }` (works on light and dark). Delete `focus:outline-none` where nothing replaces the ring (keep it only on inputs that already add `focus:ring-2`).
- [ ] **Step 2: Stepper.** `<ol>` of steps; clickable steps are real `<button type="button">`, others plain text; current step gets `aria-current="step"`; remove the fake `role="button"`/`tabindex`/`@keydown` handlers.
- [ ] **Step 3: Live regions.** `WarningBanner`: `severity === 'error'` keeps `role="alert"`, warnings use `role="status"`. The cards at `DomainResultCard.vue:151` and `AggregateTotalsCard.vue:103` stop using `role="alert"` on containers that re-render on every input (wrap the container in a single `role="status"` region instead). The URL-rejected banner in `App.vue` (exists only after PR #186 merges; skip this sentence if executing before) keeps `role="status"`; its dismiss button gets a translated accessible name (today the hard-coded English `aria-label="Dismiss"`; use the existing `url.dismiss` key).
- [ ] **Step 4: Verify.** Keyboard tour shows a visible ring on every stop in light and dark; snapshot shows `aria-current` on the current step; `vue-tsc`, `npm test`, `lint`.
- [ ] **Step 5: Commit** `fix(a11y): visible focus rings, stepper semantics, calmer live regions`.

### Task 5: Tables and charts

**Files:**
- Modify: `src/components/results/MgmtSizingTable.vue`, `src/components/input/MgmtAdvancedSizing.vue`, `src/components/shared/ManagementSummary.vue`, `src/components/results/charts/{Cores,Ram,Storage}Chart.vue`, locale files (`a11y.table.*`, `a11y.chart.*` with `{required}`, `{available}`, `{unit}` placeholders)

- [ ] **Step 1: Tables.** Every `<table>` gets `<caption class="sr-only">` with a translated name; header cells `scope="col"`, row-header cells `scope="row"`.
- [ ] **Step 2: Charts.** The canvas gets `role="img"` and an `aria-label` built from a translated sentence containing the chart's required and available values (e.g. "Cores: 480 required, 512 available"); props already carry both numbers, so no engine change. Colour is not the only carrier of required-vs-available (already labelled in the legend: confirm in the browser).
- [ ] **Step 3: Verify.** Snapshot: each table announced with its caption, each chart exposed as an image with its numbers; `vue-tsc`, `npm test`, `lint`, `npm run build`.
- [ ] **Step 4: Final browser pass:** complete the whole wizard and an export by keyboard only, in `fr` locale too; note anything still unreachable in the PR description.
- [ ] **Step 5: Commit** `feat(a11y): table captions and chart text alternatives`; CHANGELOG entry under Unreleased/Changed.

## Open calls for the executor (rule and ledger)

- Toggle button groups use `aria-pressed` rather than converting to radios: keeps current visuals and behaviour; revisit if a screen-reader pass says otherwise.
- Whether to add `eslint-plugin-vuejs-accessibility`: not in this plan (new dependency); mention as a follow-up in the PR.
