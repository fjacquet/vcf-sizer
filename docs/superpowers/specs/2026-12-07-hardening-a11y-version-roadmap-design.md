# Roadmap: hardening, accessibility, VCF 9.1 / 9.1.2 version support

Date: 2026-12-07. Status: approved by user in conversation (order and calls below).

## Intent
Workbook `vcf-9.1.1-9.1.2-planning-and-preparation-workbook.xlsx` (v1.9.1.200, 2026-11-24) changed
the management sizing numbers. Users must be able to size for **9.1 or 9.1.2**. Before building on
the URL state and RAID math, fix the audit findings; fix the keyboard/screen-reader blockers found
by comparing the UI with the modern-web-guidance guides.

## Goals
- Sizer output matches the matching workbook version for the same inputs.
- Shared links are safe to open (bounded, never crash, tell the user when rejected).
- Keyboard-only and screen-reader users can complete the wizard.

## Non-goals / anti-goals
- No 9.0 support. No new features beyond what a track lists.
- Old share links must NOT silently change numbers (they hydrate as 9.1).
- No copying workbook quirks blindly (see ESA open point).

## Constraints
Engine stays Vue-free; `calculationStore` has no `ref()`; warnings use i18n keys; 4 locales
(new strings need en + fr-CH + de-CH + it-CH). One PR per step. Clean old branches first.

## Approaches (version support)
1. **Versioned tables (chosen):** `vcfVersion: '9.1' | '9.1.2'` in inputStore + Zod URL schema;
   `constants.ts` holds one table set per version; engine branches only where logic differs.
2. Two parallel engines: rejected, every fix lands twice.
3. 9.1.2 only, 9.1 as frozen fixture: rejected, drops 9.1 sizing.

## Order
0. Baseline: `npm ci`; vitest, vue-tsc, eslint, build green. (Needs user OK to install.)
1. **Track A hardening:** (1) `main.ts` `s=` vs `c=` bug; (2) Zod bounds on all numeric/URL fields,
   cap domains and name length; (3) validate override `size` (drop invalid); (4) `npm audit fix`,
   delete expired osv ignore; (5) delete dead `calcStorage`, `engine/validation.ts`,
   `placeholder.test.ts`, unused `vue-router`, `@types/dompurify`; (6) `hydrateFromUrl` returns a
   status and the UI shows a "link could not be loaded" notice; (7) move build tools to devDependencies.
2. **Track C phase A:** versioned tables (vCenter disk, VCFMS worker, SSP), `vcfVersion` field,
   selector in Topology step, URL field (absent = 9.1, new sessions default 9.1.2).
3. **Track B accessibility:** domain tabs (`role=tablist/tab`, arrows, keyboard rename); label
   `for`/`id`; native `<dialog>` for ConfirmationDialog and replace `window.confirm`; focus-visible
   rings; `th scope` + `caption`; `role=status` for warnings; chart text alternative; stepper
   `aria-current`. Parallel-safe with C (different files).
4. **Track C phase B:** VCFMS overhead-driven worker count; ESA RAID multiplier.
5. **Track C phase C:** Supervisor, VCF Operations CA, Fleet DR, license hub (9.1.2-only).

## Open points (builder resolves, marked as calls)
- ESA multiplier: workbook uses 1.5 at >=7 hosts, 1.25 at exactly 6; repo uses 1.25 at >=6.
  Resolve in phase B against Broadcom docs (Perplexity MCP), not by copying the workbook.
- 9.1.1 vs 9.1.2 numbers assumed identical (workbook covers both); confirm while diffing.
- `ransomwareCloud` / `crossCloudMobility` tabs vanished from the workbook: decide keep/remove in phase C.
- Not audited: `usePptxExport.ts`, most Vue components, CI workflows beyond `ci.yml`.
