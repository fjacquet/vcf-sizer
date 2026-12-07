# Track C Phase A: Versioned Tables Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Let the user size the management domain for VCF 9.1 or 9.1.2; the plain table values that changed between the workbooks come out right for each.

**Architecture:** `engine/mgmt/constants.ts` keeps the 9.1 tables and adds a small per-version override map for the four categories whose numbers changed. `getApplianceSpec`, `calcAppliances`, `calcWldOverhead` and `calcManagementFull` take a `version` argument defaulting to `'9.1'` (engine tests stay valid). `inputStore.vcfVersion` holds the choice; URL state carries it; a selector sits in the Topology step.

**Tech Stack:** Vue 3, Pinia, Zod 4, Vitest (node env).

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md` (Track C phase A). Plan 2 of 3. Starts after Track A (PR #186) merges; branch from `main`.

## Global Constraints

- Engine imports nothing from Vue/Pinia (CALC-01); `calculationStore.ts` has no `ref()` (CALC-02).
- New UI strings in all 4 locale files `src/i18n/locales/{en,fr,de,it}.json`.
- `type VcfVersion = '9.1' | '9.1.2'`, defined in `src/engine/mgmt/types.ts`. The stored value `'9.1'` means 9.1.0 (workbook v1.9.1.001, May-4-2026); every user-facing label says "9.1.0", never "9.1".
- 9.1.1 is not offered: the 9.1.2 workbook (v1.9.1.200, Nov-24-2026) documents only 9.1.2.0. The selector note says 9.1.1 is not modelled separately.
- Old share links (no `vcfVersion` field) hydrate as `'9.1'` so their numbers never change. A fresh session (no `?c=`) defaults to `'9.1.2'`.
- Source of truth for values: `~/Downloads/vcf-9.1.1-9.1.2-planning-and-preparation-workbook.xlsx`, sheet "Static Reference Tables", versus `docs/vcf-9.1-planning-and-preparation-workbook.xlsx`. Do not commit the new xlsx unless the user says so; cite sheet rows in comments.
- Commits: conventional, end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`, written via `git commit -F <file>`. Do not stage `CLAUDE.md` or `.serena/project.yml`. Do not merge PRs.

## Values that differ in 9.1.2 (only these; all other tables are identical)

| Table (workbook rows) | size | 9.1.0 | 9.1.2 |
|---|---|---|---|
| vCenter disk, Default tier (R49, R54, R59, R64, R69) | tiny / small / medium / large / xlarge | 604 / 694 / 858 / 1158 / 1783 | 619 / 734 / 933 / 1383 / 2308 |
| VCF Automation disk (R143-R145) | small / medium / large | 717 / 334 / 430 | 600 / 900 / 1200 |
| VCF Operations for networks disk (R223-R227) | large / xlarge | 1024 / 1024 | 2048 / 2048 |
| SSP (R270-R280) cores / RAM GB / disk GB | medium | 112 / 414 / 4096 | 64 / 222 / 3260 |
| | large | 160 / 606 / 5120 | 96 / 350 / 3600 |
| | xlarge | 192 / 734 / 6656 | 160 / 606 / 6120 |

Not in this phase (phase B/C): VCFMS worker count and sizing (new per-instance-type tables), Identity Broker/Salt/Depot per-service tables, Supervisor, Operations CA, Fleet DR, licensing. The 9.1.2 VCFMS worker keeps 9.1 values here; the UI must not claim otherwise (Task 4 note).

## Review Focus

- Old link without `vcfVersion` loads as 9.1 with unchanged numbers (Task 3).
- `vcfVersion: "9.2"` or a number in a link: whole link rejected, notice shown, no crash (Task 3).
- Dedicated and colocated paths both honour the version: workload vCenter overhead (`calcWldOverhead`) as well as management appliances (Task 2).
- Switching version does not reset workload domains or other inputs (Task 4).
- Exports (Markdown/PPTX) show the version used (Task 4).

---

### Task 1: Versioned lookup in `engine/mgmt`

**Files:**
- Modify: `src/engine/mgmt/types.ts` (add `VcfVersion`), `src/engine/mgmt/constants.ts`
- Test: `src/engine/mgmt/constants.test.ts`

**Interfaces:**
- Produces: `export type VcfVersion = '9.1' | '9.1.2'`; `export const VCF_VERSIONS: readonly VcfVersion[]`; `getApplianceSpec(category, size, version: VcfVersion = '9.1'): ApplianceSpec`.

- [ ] **Step 1: Write failing tests** in `constants.test.ts`: for each row of the table above, `getApplianceSpec(cat, size, '9.1.2')` returns the 9.1.2 numbers (cores/RAM unchanged for vCenter, Automation, vRNI; SSP all three fields) and `getApplianceSpec(cat, size)` / `(…, '9.1')` still returns the 9.1 numbers. One test that every size in every `TABLES` category resolves for `'9.1.2'` (override must not drop sizes).
- [ ] **Step 2: Run** `npx vitest run src/engine/mgmt/constants.test.ts`. Expected: FAIL on the 9.1.2 assertions.
- [ ] **Step 3: Implement.** Add `VCF_VERSION_OVERRIDES: Record<'9.1.2', Partial<Record<MgmtApplianceCategory, Record<string, Partial<ApplianceSpec>>>>>` holding only the changed fields; `getApplianceSpec` returns `{ ...base, ...override }` for `'9.1.2'` (the base object is never mutated). Comment each override with its workbook rows.
- [ ] **Step 4: Run** the file again. Expected: PASS.
- [ ] **Step 5: Commit** `feat(mgmt): versioned appliance tables for VCF 9.1.2`.

### Task 2: Thread `version` through the engine and calculation store

**Files:**
- Modify: `src/engine/mgmt/appliances.ts` (`calcAppliances(config, version = '9.1')`), `src/engine/mgmt/wldOverhead.ts` (`calcWldOverhead(wlds, version = '9.1')`), `src/engine/mgmt/index.ts` (`calcManagementFull(config, wlds, version = '9.1')`), `src/stores/calculationStore.ts` (pass `input.vcfVersion`), `src/stores/inputStore.ts` (add `vcfVersion = ref<VcfVersion>('9.1.2')` and export it)
- Test: `src/engine/mgmt/index.test.ts` (or the existing mgmt integration test), `src/stores/calculationStore.test.ts`

**Interfaces:**
- Consumes: Task 1 `getApplianceSpec(..., version)`, `VcfVersion`.
- Produces: `inputStore.vcfVersion: Ref<VcfVersion>`.

- [ ] **Step 1: Write failing tests.** Engine: `calcManagementFull(defaultConfig, [], '9.1.2').totalDiskGB` exceeds the `'9.1'` result for the default profile (vCenter, Automation present); a workload domain with enough hosts to trigger the `calcWldOverhead` vCenter line yields a larger vCenter disk at `'9.1.2'`. Store: setting `input.vcfVersion = '9.1'` vs `'9.1.2'` changes `management.totalDiskGB` (use real Pinia stores, like the existing store tests).
- [ ] **Step 2: Run** the two test files. Expected: FAIL (version ignored).
- [ ] **Step 3: Implement** the parameter threading; call sites pass the version into `getApplianceSpec`. `grep -rn "getApplianceSpec\|calcAppliances(\|calcWldOverhead(\|calcManagementFull(" src` must show every non-test caller updated (exports and `useUrlState.ts`'s `isValidApplianceSize` need no version).
- [ ] **Step 4: Run the full suite** `npm test`. Existing tests that assert 9.1 absolute numbers through the store (default is now `'9.1.2'`) are fixed by pinning `vcfVersion = '9.1'` in their setup, not by editing expected numbers. Expected: all PASS.
- [ ] **Step 5: Commit** `feat(mgmt): thread VCF version through engine and calculation store`.

### Task 3: URL state carries `vcfVersion`

**Files:**
- Modify: `src/composables/useUrlState.ts` (`InputStateSchema`, `hydrateFromUrl`, `generateShareUrl`)
- Test: `src/composables/useUrlState.test.ts`, `src/composables/useUrlState.hydrate.test.ts`

**Interfaces:**
- Consumes: `inputStore.vcfVersion`, `VCF_VERSIONS`.
- Produces: schema field `vcfVersion: z.enum(['9.1', '9.1.2']).default('9.1')`.

- [ ] **Step 1: Write failing tests.** (a) A link JSON without `vcfVersion` hydrates to `store.vcfVersion === '9.1'` even though the store default is `'9.1.2'`. (b) Round trip: set `'9.1.2'`, `generateShareUrl`, reset, hydrate: `'9.1.2'`. (c) `vcfVersion: '9.2'` and `vcfVersion: 9.1` return `'rejected'`.
- [ ] **Step 2: Run** both files. Expected: FAIL.
- [ ] **Step 3: Implement.** Schema default `'9.1'` (the default applies to old links, the store default applies to fresh sessions: add a comment saying so). Hydrate assigns it; share URL serialises it.
- [ ] **Step 4: Run** `npm test`. Expected: PASS.
- [ ] **Step 5: Commit** `feat(url): persist VCF version in share links, old links stay 9.1`.

### Task 4: Selector, strings, exports

**Files:**
- Modify: `src/components/shared/TopologySelector.vue` (or `ManagementDomainSection.vue`; put it where `managementArchitecture` is chosen), `src/i18n/locales/{en,fr,de,it}.json` (keys `version.label`, `version.v910` ("9.1.0"), `version.v912` ("9.1.2"), `version.vcfmsNote`, `version.v911Note`), `src/composables/useMarkdownExport.ts`, `src/composables/usePptxExport.ts`, `CHANGELOG.md`
- Test: `src/composables/useMarkdownExport.test.ts`

- [ ] **Step 1: Write failing test:** the Markdown report contains the VCF version string for the selected version.
- [ ] **Step 2: Run** it. Expected: FAIL.
- [ ] **Step 3: Implement.** A two-option radio group bound to `input.vcfVersion` (native `<input type="radio">` in a `<fieldset><legend>`, keyboard-usable). Changing it calls no reset. Show `version.vcfmsNote` ("VCF Management Services worker sizing uses 9.1.0 values; 9.1.2 model arrives in a later update") under it, and `version.v911Note` ("9.1.1 is not modelled separately"). Add the version to the Markdown and PPTX exports. CHANGELOG Unreleased entry.
- [ ] **Step 4: Run** `npm test`, `npx vue-tsc --noEmit`, `npm run lint`, `npm run build`. Expected: all clean (lint baseline 7 warnings, 0 errors).
- [ ] **Step 5: Manual check** in the browser (`npm run dev`): switching 9.1 → 9.1.2 changes the management disk total, workload domains stay, Share link round-trips, a pre-change link (generate one on `main` first) loads as 9.1.
- [ ] **Step 6: Commit** `feat(ui): VCF version selector and export labelling`.

## Open calls for the executor (rule and ledger)

- 9.1.1 vs 9.1.2 numbers: workbook history documents only 9.1.2.0; 9.1.1 is not offered and the UI says so.
- Whether `vcfVersion` also belongs in the Zod `ManagementDomainSchema`: no, kept global next to `managementArchitecture`.
