# Track C Phase C1: VCFMS 9.1.2 Overhead-Driven Worker Model Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax. Do not start Task 2 before the Decisions below are answered.

**Goal:** For `vcfVersion === '9.1.2'`, size the VCFMS worker tier the way the 9.1.2 workbook does: per-node CPU/RAM/disk by deployment model and size, and a node count driven by Day-N overhead. 9.1.0 keeps the tables shipped in PR #190.

**Architecture:** Engine-only plus inputs. A pure function `calcVcfmsWorkers(inputs, version)` in `src/engine/mgmt/vcfmsWorkers.ts` returns `{ nodeCount, perNode: ApplianceSpec, runtimeDiskGB }`. `calcAppliances` calls it for the `vcfmsWorker` category when version is '9.1.2' and keeps the PR #190 path for '9.1'. New inputs (log management, real-time metrics) live in `inputStore`, the share-link schema (default off, absent = off), and one small UI block.

**Tech Stack:** TypeScript engine, Vitest, Zod, vue-i18n (4 locales).

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md`. Source workbook: v1.9.1.200 (`wb/new.xlsx` in the scratchpad; the repo's `docs/` copy is 9.1.0). Cells: "Static Reference Tables" B313-J398, "Management Domain Sizing" J22/J23/K23/L23/M23.

## Findings (workbook v1.9.1.200)

Per-node worker spec, First Instance (R332-R366):

| Model / size | Nodes (base) | CPU | RAM GB | Disk GB (tier total) |
|---|---|---|---|---|
| Simple / Small | 2 | 12 | 24 | 2900 |
| HA / Small | 3 | 10 | 16 | 2800 |
| HA / Medium | 3 | 12 | 24 | 3300 |
| HA / Large | 3 | 16 | 32 | 4002 |

Additional Instance has its own rows (Simple/Small 1 node, HA S/M/L 3 nodes; disk 1000/1000/1202/1500). Out of scope: the app has no instance-model input.

Node count (J394, First Instance): if log management and real-time metrics are both excluded, `MAX(D388, D389)` (Large: +1); otherwise Large = `MAX(D388, D389)`, Simple = `MAX(4, ...)`, HA = `MAX(5, ...)`. D388 = `ROUNDUP(RAM overhead / MAX(1, G393 - 8))`, D389 = `ROUNDUP(CPU overhead / MAX(1, F393 - 4))` where F393/G393 are the per-node CPU/RAM (log management Small = 16/32, Medium/Large = 24/48 when chosen). Overhead = log management replicas x table cost + real-time metrics table cost (+ software depot and identity broker, Additional Instance only).

Disk (M23) = tier disk table value + `SUM(E393:E396)` (log, RTM 205, depot, identity broker disk).

In 9.1.2 log management and real-time metrics are worker overhead, not separate appliance rows. The 9.1.0 sheet had them as rows.

## Decisions needed before Task 2 (not mine to settle)

1. **vRLI in 9.1.2.** The repo's `vrli` appliance (9.1.0 model) has no row in the 9.1.2 sheet; log management moves onto the workers. Options: (a) in 9.1.2 hide `vrli` and add a "Log management" toggle that feeds worker overhead (workbook-faithful, recommended); (b) keep `vrli` and ignore log overhead (simpler, wrong vs. workbook).
2. **Real-time metrics:** add an include toggle (default off). Recommended.
3. **Cached values are inconsistent.** The workbook's cached results show Day-0 overhead (18.8 CPU / 28.14 RAM, Additional Instance only) while its inputs say First Instance. Task 1 therefore recomputes golden scenarios instead of trusting cached cells.

## Global Constraints

- Engine has zero Vue imports; `calculationStore` has no `ref()`; warnings use i18n keys; locale text inserted, never JSON re-serialised.
- 9.1.0 results must not change in this plan. Old share links (no `vcfVersion`) load as '9.1'.
- New share-link fields default to off when absent.

## Review Focus

- Large HA with both overheads off: nodes = base + 1 per J394, not 3.
- `included: false` worker stays 0 lines; version '9.1' output identical to PR #190 (regression test).
- Simple + Medium/Large: workbook has no Simple row for those sizes; ruling: use Simple/Small values.
- Stretch behaves as HA.
- Share link round trip with the new fields; invalid values reject the link.

### Task 1: Golden scenarios from the workbook

**Files:** scratchpad script only; fixture `src/engine/mgmt/vcfmsWorkers.golden.ts` (data, no logic).

- [ ] Step 1: recalculate the workbook for each combination of model {Simple, HA} x size {Small, Medium, Large} x logs {Exclude, Small, Medium, Large} x RTM {Exclude, Include} using LibreOffice headless if installed, else evaluate J394/D388/D389 by hand in Python from the formulas above. State which method was used.
- [ ] Step 2: write at least 12 scenarios to the fixture as `{ model, size, logs, rtm, nodes, cpuPerNode, ramPerNode, diskGB }`; ledger any scenario where cached and recomputed values disagree and rule.

### Task 2: `calcVcfmsWorkers`

**Files:** Create `src/engine/mgmt/vcfmsWorkers.ts`, `vcfmsWorkers.test.ts`; Modify `constants.ts` (tables).

**Interfaces:** Produces `calcVcfmsWorkers(i: { mode: DeploymentMode; size: 'small'|'medium'|'large'; logs: 'exclude'|'small'|'medium'|'large'; logReplicas: number; rtm: boolean }): { nodeCount: number; perNode: ApplianceSpec; runtimeDiskGB: number }`.

- [ ] Step 1: failing test that asserts every golden scenario.
- [ ] Step 2: RED; implement from the Findings; GREEN; full suite.
- [ ] Step 3: commit.

### Task 3: Wire into `calcAppliances` for 9.1.2

**Files:** Modify `appliances.ts`, `types.ts` (config gets `logManagement`, `realTimeMetrics`), `appliances.test.ts`.

- [ ] Step 1: failing tests: 9.1.2 Medium HA = 3 x 12/24, disk tier 3300; 9.1.0 unchanged (PR #190 values); override nodeCount still a base count.
- [ ] Step 2: RED, implement (per-node `diskGB` stays the tier table value divided out or carried in `totalDiskGB`; keep PR #190's line-level convention), GREEN, suite.
- [ ] Step 3: commit.

### Task 4: Inputs, share link, UI, exports

**Files:** `inputStore.ts`, `useUrlState.ts` (+hydrate test), `calculationStore.ts`, a small block in `MgmtAdvancedSizing.vue` or `TopologySelector.vue`, locales x4, `useMarkdownExport.ts`, `usePptxExport.ts`.

- [ ] Step 1: failing tests: share-link round trip, absent = off, invalid rejects; store passes the inputs; markdown row appears.
- [ ] Step 2: implement; a11y: fieldset/legend, labelled controls.
- [ ] Step 3: update the `version.vcfmsNote` text (9.1.2 now has its own model), CHANGELOG, run vitest/build/lint, final fresh Opus review, rulings in the wrap-up.

## As built (rulings, after execution)

- Decisions answered by the user: hide vrli in 9.1.2 and add a log toggle (yes); real-time metrics toggle (yes).
- Config fields are `vcfmsLogs` / `vcfmsLogReplicas` / `vcfmsRtm`; tables live in `vcfmsWorkers.ts`.
- Golden scenarios: 56, recalculated with LibreOffice headless; all pass.
- Override `nodeCount` on a 9.1.2 worker stays a base count (hand-made links only); no UI row sets it.
- Deferred: Markdown/PPTX exports do not list the log/RTM inputs (appliance totals do include their effect); fr/de/it unaccented; no hint when switching 9.1.0 to 9.1.2 drops vRLI capacity.
