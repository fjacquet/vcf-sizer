# Track C Phase C2: Supervisor, Licensing Hub, Operations CA, Validated Solutions Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax. Do not start Task 2 before the Decisions below are answered.

**Goal:** Add the 9.1.2 management appliances the workbook sizes and the repo does not: Management Domain Supervisor and the vDefend/AVI Licensing Hub; model VCF Operations Continuous Availability; settle the vanished validated solutions and the Fleet DR sheet.

**Architecture:** Two new `MgmtApplianceCategory` values (`supervisor`, `licensingHub`), spec tables in `constants.ts`, included in `ALL_CATEGORIES` and profiles (default excluded), available only when `vcfVersion === '9.1.2'`. Operations CA is a node-count rule on `vrops`, not a new category.

**Tech Stack:** TypeScript engine, Vitest, Zod, vue-i18n.

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md` (phase C). Source: workbook v1.9.1.200, "Management Domain Sizing" rows 13/17/24-26, "Static Reference Tables" R309-R312 and R399-R416.

## Findings

| Item | Workbook | Repo today |
|---|---|---|
| Supervisor | mode Excluded / Single Node (1) / High Availability (3); size Tiny 2/8/48, Small 4/16/48, Medium 8/24/48, Large 16/32/48, Xlarge 32/64/48 (CPU/RAM GB/disk GB) | absent |
| Licensing hub (vDefend + AVI) | Include = 1 node, 6 CPU / 12 GB / 256 GB (R309-R312) | absent |
| Operations CA | input E32 "VCF Operations Continuous Availability"; J24 raises vrops node count (Include with Simple model), collector J25 = 1 when HA/CA included | not modelled |
| License Server | 1 node 2/4/12 when VCF Operations or its HA is included, First Instance only | absent |
| ransomwareCloud / crossCloudMobility | sheets removed in the 9.1.2 workbook | validated-solution toggles still exist (`defaults.ts:59-60`, `useUrlState.ts:101-108`, `validation.ts:117-118`, `MgmtValidatedSolutions.vue`) |
| Fleet DR | new sheet is a deployment value checklist (PNR VM name, IPs, certs); no CPU/RAM/disk sizing | absent |

## Decisions needed before Task 2 (not mine to settle)

1. **ransomwareCloud / crossCloudMobility:** recommended = keep for 9.1.0, hide in the UI for 9.1.2 and ignore their share-link values (no schema change, no link breaks). Alternative: remove both everywhere (breaks nothing in the schema thanks to `.strip()`, but loses 9.1.0 sizing).
2. **Fleet DR:** recommended = not modelled (the sheet has no sizing); note it in the CHANGELOG. Alternative: a one-VM "Fleet DR (PNR)" line needs a spec the workbook does not give.
3. **License Server and Operations CA exact formulas:** J24 and K24 are long nested IFs; Task 1 extracts them into a scenario table before any code (same method as plan C1).

## Global Constraints

- Engine zero Vue imports; `calculationStore` no `ref()`; i18n keys in 4 locales, text inserted not re-serialised.
- 9.1.0 results unchanged; new categories default excluded and are ignored for '9.1'.
- New share-link overrides are optional; absent = excluded.

## Review Focus

- Supervisor HA = 3 nodes x size; Excluded = no line; size changes recompute.
- Licensing hub adds exactly 6/12/256 per workbook, once.
- '9.1' ignores both new categories even if a link carries them.
- Hiding the legacy validated solutions in 9.1.2 does not drop their stored values (switching back to 9.1.0 restores them).
- Operations CA does not change the 9.1.0 result.

### Task 1: Golden scenarios

- [ ] Step 1: recompute (LibreOffice headless if available, else by hand) Supervisor (3 modes x 5 sizes), licensing hub on/off, Operations CA on/off x Simple/HA x Small/Medium/Large for vrops/collector/license server; write them to `src/engine/mgmt/supervisor.golden.ts` (data only).
- [ ] Step 2: ledger the method and any cached-versus-recomputed disagreement.

### Task 2: Supervisor and licensing hub in the engine

**Files:** `types.ts`, `constants.ts`, `appliances.ts`, `profiles.ts` (default excluded), tests.

**Interfaces:** `SUPERVISOR_SPECS: Record<'tiny'|'small'|'medium'|'large'|'xlarge', ApplianceSpec>`, `LICENSING_HUB_SPEC: ApplianceSpec = {cores: 6, ramGB: 12, diskGB: 256}`; supervisor node count Single = 1, HA = 3 (no separate HA flag: use `nodeCount` override 1 or 3, default 3 in HA/stretch, 1 in Simple, matching J13).

- [ ] Step 1: failing tests from the golden file; '9.1' ignores the categories.
- [ ] Step 2: RED, implement, GREEN, full suite, commit.

### Task 3: Operations CA and License Server

- [ ] Step 1: failing tests from the golden scenarios.
- [ ] Step 2: implement as a rule in `appliances.ts` guarded by version '9.1.2'; a new `opsContinuousAvailability: boolean` in the management config, default false.
- [ ] Step 3: GREEN, suite, commit.

### Task 4: Inputs, share link, UI, exports, validated solutions

**Files:** `inputStore.ts`, `useUrlState.ts` (+test), `MgmtOptionalAppliances.vue`, `MgmtValidatedSolutions.vue`, locales x4, markdown/PPTX exports.

- [ ] Step 1: failing tests: share-link round trip for the new fields; absent = excluded; legacy values survive a 9.1.2 -> 9.1.0 switch.
- [ ] Step 2: implement per Decisions 1 and 2; labelled controls, fieldset/legend, a11y parity with Track B.
- [ ] Step 3: CHANGELOG (Fleet DR not modelled, and why), vitest/build/lint, final fresh Opus review, rulings in the wrap-up.

## As built (rulings, after execution)

- User decisions: keep legacy validated solutions for 9.1.0 and hide/ignore in 9.1.2; Fleet DR not modelled (note in CHANGELOG).
- **Operations CA:** in "Management Domain Sizing" J24 the CA input (E32) only turns VCF Operations on, with the same node counts as a plain Operations include. It has no distinct sizing, so it is not modelled.
- **License Server (2/4/12):** applies to the 9.1.0 sheet as well (pre-existing gap), not a 9.1.2 change. Deferred.
- Golden file dropped: Supervisor and hub values are direct table lookups (no formula), so tests assert the table values; Operations CA has no sizing to snapshot.
- Licensing hub count is pinned to 1 in the engine (review finding).
- Deferred: Supervisor node field accepts 2 when typed (a 1/3 select would fit better); "Nodes" controls share one generic accessible name; no test for hidden solutions surviving a 9.1.2 to 9.1.0 switch in the store/link.
- Supervisor nodes: UI slider allows 1 or 3 (min 1, max 3, step 2); the engine accepts any count from a hand-made link.
- Licensing hub: fixed spec, UI shows only the checkbox.
- 9.1.2 ignores `ransomwareCloud` / `crossCloudMobility` inside `calcManagementFull`, so validation warnings count consistently.
