# Track C Phase B: VCFMS Worker Count and ESA RAID Multiplier Plan

> **For agentic workers:** REQUIRED SUB-SKILL: superpowers:executing-plans. Steps use checkbox syntax.

**Goal:** Make the VCFMS worker node count follow the workbook's size/deployment rules, and settle the ESA RAID multiplier question against Broadcom sources.

**Architecture:** Engine-only change in `src/engine/mgmt/appliances.ts` plus a constants table. No store/UI change; results flow through `calcAppliances`. ESA multiplier gets a pinning test, no behaviour change.

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md` (Track C phase B, open point 1).

## Findings (workbook v1.9.1.200, "Management Domain Sizing" J20/J21/M21, "Static Reference Tables" R272-R306)

| Item | Workbook | Repo today |
|---|---|---|
| Control nodes | Simple 1, HA 3 | same (1, x3 fan-out) |
| Worker nodes, First Instance | Simple = 3; HA by size: Small 3, Medium 3, Large 4 | 1 (x3 under HA/stretch) = Simple 1, HA 3 for every size |
| Worker nodes, Additional Instance | Large 3, else 2 | not modelled |
| Worker disk | 100 GB x nodes + runtime volume (First: S 2600 / M 3000 / L 3702; Additional: S 800 / M 1002 / L 1200) | 100 GB x nodes only |
| ESA RAID-5 multiplier | none per host count; 1.5 only in the mgmt FTT multiplier (R18) | 1.5 at 3-5 hosts, 1.25 at >=6 |

Gaps to close: Simple worker count 1 -> 3; Large HA worker count 3 -> 4; runtime disk volume.
"Additional Instance" is out of scope (no instance-model input exists; it belongs with phase C fleet work).

## Rulings (provisional, made with the spec as authority)

- **ESA multiplier: keep the repo's 1.25 at >=6 hosts.** Broadcom KB 463825 and 405876, KB 444255 (5 nodes = 2+1, 6 nodes = 4+1) and Yellow-Bricks agree that 6+ hosts use 4+1 (1.25x), 3-5 use 2+1 (1.5x). The workbook's ">=7" reading is not supported by those sources. Likely cause: Host Rebuild Reserve (6 hosts minus 1 reserved = 5 usable). The KB pages could not be fetched in full (blocked), so the HRR explanation is unverified. Cost if wrong: 6-host ESA clusters would be slightly under-sized. Action: pin with a test, no code change.
- **Runtime volume is in scope** only if the 9.1.0 numbers match; Task 1 checks which workbook version is in `docs/` and the 9.1.0 values first. If 9.1.0 differs, the new values go in `V912_OVERRIDES`; otherwise they are base values.

## Global Constraints

- Engine has zero Vue imports; warnings use i18n keys; `calculationStore` has no `ref()`.
- Decision (user): worker numbers apply to 9.1.0 and 9.1.2 alike, so old links' management totals change on purpose.
- Locale text inserted, never JSON re-serialised.

## Review Focus

- `deploymentMode` 'simple' with Large size: workers 3 (not 4); 'stretch' behaves as HA.
- Profile override `nodeCount` on vcfmsWorker still wins over the computed count.
- Worker disk with `included:false` stays 0.
- Existing tests that hard-code worker totals (`appliances.test.ts:107-165`, `index.test.ts:244-260`) move with the new numbers, not loosened.

### Task 1: Establish which numbers apply to 9.1.0 vs 9.1.2

**Files:** read-only; `docs/vcf-9.1-planning-and-preparation-workbook.xlsx`, `src/engine/mgmt/constants.ts` (`V912_OVERRIDES`).

- [ ] Step 1: read the workbook "Version History" sheet and name the version of the file in `docs/`; ledger it.
- [ ] Step 2: decide base vs override placement for worker nodes (3/3/4, Simple 3) and runtime volume; ledger as a Ruling.

### Task 2: Worker count by size and deployment mode

**Files:** Modify `src/engine/mgmt/constants.ts`, `src/engine/mgmt/appliances.ts`; Test `appliances.test.ts`, `index.test.ts`.

**Interfaces:** Produces `VCFMS_WORKER_NODES: Record<'small'|'medium'|'large', number>` (3, 3, 4) and a count rule `vcfmsWorkerCount(size, mode)`: `simple` -> 3; `ha`/`stretch` -> table value. Replaces the `nodeCount x 3` fan-out for `vcfmsWorker` only (control keeps fan-out).

- [ ] Step 1: failing tests: Simple/medium = 3 workers; HA/small = 3; HA/large = 4; stretch/large = 4; override nodeCount beats the rule; `included:false` = 0 lines.
- [ ] Step 2: run, confirm RED for the right reason.
- [ ] Step 3: implement; default worker count comes from the table; `vcfmsWorker` stays in `HA_FANOUT_CATEGORIES` only for an explicit nodeCount override (treated as a base count).
- [ ] Step 4: update the hard-coded totals in `appliances.test.ts` and `index.test.ts` to workbook-derived values; full suite green.
- [ ] Step 5: commit.

### Task 3: Worker runtime volume

**Files:** Modify `constants.ts`, `appliances.ts`; Test `appliances.test.ts`.

**Interfaces:** Produces `VCFMS_WORKER_RUNTIME_DISK_GB` (S 2600 / M 3000 / L 3702, First Instance totals); `totalDiskGB` for the worker line = 100 x nodes + that value (per Task 1 placement).

- [ ] Step 1: failing test: medium HA worker line disk = 3x100 + 3000.
- [ ] Step 2-4: RED, implement (add to the line total, not the per-node spec, so per-node `diskGB` stays 100), GREEN, full suite.
- [ ] Step 5: update the comment in `constants.ts:99-104` that explains why the volume was skipped; commit.

### Task 4: Pin the ESA multiplier

**Files:** Test `src/engine/storage.test.ts`; comment in `src/engine/storage.ts:9-17` with the Broadcom KB ids.

- [ ] Step 1: tests: `vsanEsaRaidOverhead(5, ..)` = 1.5, `(6, ..)` = 1.25, `(7, ..)` = 1.25 (should already pass; GREEN is expected, not a failure).
- [ ] Step 2: add the KB references to the comment; commit.

### Task 5: Docs and wrap-up

- [ ] CHANGELOG entry (worker counts and runtime volume change sizing; ESA unchanged and why).
- [ ] If worker rules are 9.1.2-only, add a version note in the `version.*` locale strings (4 locales, text insertion).
- [ ] Verify: `npx vitest run`, `npm run build`, lint. Final fresh Opus review; list rulings in the wrap-up.
