# Track A: Hardening Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Fix the audit's must-fix and should-fix findings (shared-link bugs and bounds, dependency advisories, dead code) before the 9.1.2 version work builds on them.

**Architecture:** All changes are local fixes in existing layers. `useUrlState.ts` gets bounded Zod schemas and a status-returning `hydrateFromUrl`; `uiStore` gets one ephemeral flag; `engine/mgmt/constants.ts` gets one validator. No new modules except two test files.

**Tech Stack:** Vue 3, Pinia, Zod 4, lz-string, Vitest (node env), npm.

**Spec:** `docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md` (Track A, items 1-7). This is plan 1 of 3; later plans: Track C phase A, Track B accessibility, Track C phases B/C (each gets its own plan after the previous merges).

## Global Constraints

- Engine files import nothing from Vue/Pinia (CALC-01); `calculationStore.ts` has no `ref()` (CALC-02).
- Validation/user-facing messages use i18n keys in all 4 locale files: `src/i18n/locales/{en,fr,de,it}.json`.
- Ephemeral UI flags live in `uiStore`, never in `InputStateSchema` (WIZARD-07).
- Share-link param is `c` (`useUrlState.ts`). Do not rename it.
- Do not stage `CLAUDE.md` or `.serena/project.yml` (pre-existing local edits); `git add` explicit paths only.
- Commit messages: conventional commits, end with `Co-Authored-By: Claude Sonnet 5.5 <noreply@anthropic.com>`; write the message to a file and use `git commit -F <file>` (RTK hook blind spot). Do not merge PRs.
- Every bound added to a schema must be >= what the app itself can produce: slider max AND what the number box accepts (e.g. `vmCount` slider max is 2000, but typing 5000 works), plus store behaviour (`addDomain` has no cap, `duplicateDomain` appends a suffix each time). The user's own Share link must always load.
- Nothing in this plan may be committed, pushed or PR'd without the user's explicit go at execution time; `npm ci` also needs approval.

## Review Focus

- Absurd numbers reach the engine either via `?c=` or by typing in the number box: must finish fast, not hang the tab (Task 3 guards the engine, Task 4 the link).
- A link from the app's own Share button always loads (domain count <= 50, names truncated, number-box values above slider max).
- `?c=` present but empty, garbage, or valid-LZ-but-invalid-schema: no crash, defaults shown, visible notice, landing NOT skipped.
- `?c=` garbage, empty, or valid-LZ-but-invalid-schema: no crash, defaults shown, visible "could not be loaded" notice, landing page NOT skipped.
- Share URL with extra params (`?utm=x&c=...`): still loads and skips landing.
- Exactly 50 workload domains loads; 51 is rejected.
- Override with an unknown `size` (or any `size` on `fleetManager`): app computes, no throw.

---

### Task 1: Branch and baseline

**Files:** none modified except the committed spec/plan docs.

- [ ] **Step 1:** Ask the user for OK to run `npm ci` (not yet granted). Then `git switch -c fix/hardening-audit-261207` from `main` (stale local branches are cleaned in Task 8).
- [ ] **Step 2:** Run `npm ci`, then `npx vitest run`, `npx vue-tsc --noEmit -p tsconfig.app.json`, `npx eslint src`, `npm run build`. Record pass/fail counts in the task report. Expected: all green. If any fail on `main`, STOP and report; do not fix inside this plan.
- [ ] **Step 3:** Commit the two docs only: `git add docs/superpowers/specs/2026-12-07-hardening-a11y-version-roadmap-design.md docs/superpowers/plans/2026-12-07-track-a-hardening.md`; message `docs: roadmap design and track A plan`.

### Task 2: Dependency advisories (audit #4, #7)

**Files:** Modify `package.json`, `package-lock.json`, `osv-scanner.toml`.

- [ ] **Step 1:** Run FULL `npm audit` (including dev) and `npm audit --omit=dev`; save both counts (the latter baseline was 11).
- [ ] **Step 2:** Run `npm audit fix` (never `--force`). Re-run both audits. The FULL-audit total must drop (moving packages between dependency groups would fake an improvement in the `--omit=dev` count, so judge the fix on the full total). Any finding that remains needs a major bump: list it in the report and do not apply it.
- [ ] **Step 3:** Remove the expired `GHSA-5p2g-fcmc-qvqq` ignore block (expired 2026-11-08; `image-size` is overridden to 2.0.4) from `osv-scanner.toml`.
- [ ] **Step 4 (after Steps 1-3 are verified):** Move build-only packages to `devDependencies`: `vite`, `tailwindcss`, `@tailwindcss/vite`, `@tailwindcss/typography`, `@vitejs/plugin-vue`. First confirm `.github/workflows/deploy.yml` installs with plain `npm ci` (dev deps present); if it uses `--omit=dev`, skip this step and say so.
- [ ] **Step 5:** Verify: `npx vitest run`, `npx vue-tsc --noEmit -p tsconfig.app.json`, `npm run build` all green; the full-audit total is lower than baseline.
- [ ] **Step 6:** Commit `package.json package-lock.json osv-scanner.toml` as `fix(deps): clear advisories, move build tools to devDependencies`.

### Task 3: Engine guard against runaway cluster counts (audit #2, root cause)

The only cost that grows with input is the `clusters.push` loop in `splitIntoClusters`. Per-field schema bounds multiply (100000 VMs x 256 vCPU / 0.1 overcommit / 1 core = ~256M hosts, ~4M clusters), so a schema alone cannot fix it, and typing a huge number in the UI (`NumberSliderInput` emits any number, `updateDomain` does not clamp) reaches the same loop with no link involved. Guard the engine.

**Files:** Modify `src/engine/workload/clusters.ts`, `src/engine/workload/constants.ts`, `src/engine/workload/types.ts`, `src/engine/workload/validation.ts`, `src/engine/workload/index.ts`, `src/stores/calculationStore.ts:114`, the four locale files. Test: `src/engine/workload/clusters.test.ts`, `src/stores/calculationStore.test.ts`.

**Interfaces:** Produces: `MAX_LISTED_CLUSTERS_PER_SITE = 1000` (constants.ts); `ClusterSplitResult.clustersListed: boolean` (false when the per-cluster array was skipped; counts `clusterCountPerSite`, `hostsPerSite`, `totalHosts` are still exact); validation error key `validation.workload.sizeImplausible` emitted by `validateWorkload` when `clustersListed` is false. `calculationStore.aggregateTotals.totalClusterCount` = sum of `clusterCountPerSite x (stretch ? 2 : 1)` per domain.

- [ ] **Step 1: Write failing tests.** `clusters.test.ts`: `splitIntoClusters({ demandHostsPerSite: 1e9, ... })` returns in < 100 ms, `clusters.length === 0`, `clustersListed === false`, `clusterCountPerSite` equals `Math.ceil(1e9 / (64 - reserve))`; a normal demand (200 hosts) still lists all clusters with `clustersListed === true`. `calculationStore.test.ts`: with `vmCount: 100000, avgVcpuPerVm: 256, cpuOvercommitRatio: 0.1, coresPerSocket: 1, socketsPerHost: 1`, `aggregateTotals` computes in < 1000 ms, `totalClusterCount` equals `clusterCountPerSite` of that domain, and `allValidationErrors` contains the key `validation.workload.sizeImplausible`. Add a stretch case asserting `totalClusterCount` is doubled with no `clusters` array.
- [ ] **Step 2:** Run `npx vitest run src/engine/workload src/stores`. Expected: FAIL.
- [ ] **Step 3:** Implement: in `splitIntoClusters` build the array only when `clusterCountPerSite <= MAX_LISTED_CLUSTERS_PER_SITE`; otherwise leave it empty and set `clustersListed: false`. Add the field to the result type and thread it through `calcWorkloadFull`'s result. Add the validation branch and the i18n key to all four locales (en: "This size is not realistic for the entered values. Check VM count, vCPU per VM and host specs."). Change `totalClusterCount` in the store to use counts, not `clusters.length`. Check every other `clusters.length` reader (`grep -rn "\.clusters" src`) and fix any that assume a populated array (e.g. per-cluster tables must show a one-line "list omitted" instead of nothing).
- [ ] **Step 4:** `npx vitest run` green. Commit as `fix(workload): cap cluster listing so absurd inputs cannot freeze the tab`.

### Task 4: Shared-link schema bounds (audit #2, first line of defence)

**Files:** Modify `src/stores/inputStore.ts` (`addDomain`, `duplicateDomain`, `renameDomain`), `src/composables/useUrlState.ts:14-102`. Create `src/composables/useUrlState.limits.test.ts`; modify `src/composables/useUrlState.test.ts`.

**Interfaces:** Produces: `MAX_WORKLOAD_DOMAINS = 50` and `MAX_DOMAIN_NAME_LENGTH = 64` exported from `src/engine/defaults.ts` (shared by store and schema so the app can never produce what its own schema rejects).

- [ ] **Step 1: Migrate the replica test first.** `useUrlState.test.ts` redefines the schemas ("must stay in sync"), so it cannot catch drift. Replace the replicas with imports of the real `WorkloadDomainSchema`, `ManagementDomainSchema`, `InputStateSchema` and delete the replicas; run the file, expect green.
- [ ] **Step 2: Write failing tests** in `useUrlState.limits.test.ts` (real schemas): `rejects vmCount 1e9`; `rejects 51 workload domains`; `accepts exactly 50`; `truncates a 200-char name to 64 instead of rejecting` (transform, not `.max`); `default payload ({}) parses`; `createDefaultWorkloadDomain(0) parses`; `vmCount 5000 (above the 2000 slider max, typed in the number box) parses`. In `inputStore.test.ts`: `addDomain is a no-op at 50 domains`; `duplicateDomain is a no-op at 50` and `duplicated name is truncated to 64`; `renameDomain truncates to 64`.
- [ ] **Step 3:** Run both files; expected FAIL.
- [ ] **Step 4: Implement.** Loose bounds only, as a first line of defence (never below what the app can produce; check `:max=` in `src/components/input/*.vue` and allow the number box 2x the slider max): `vmCount` max 100000; `avgVcpuPerVm` max 256; `avgVramGbPerVm` max 4096; `avgStorageGbPerVm` max 100000; `hostRamGB` max 16384; `hostStorageTiB` max 2000; `externalStorageUsableTiB` max 1000000; `gpuVmCount` max 100000; `vgpuMemoryGB` max 1024; `workloadDomains` `.max(MAX_WORKLOAD_DOMAINS)`; `name` `.transform(s => s.slice(0, MAX_DOMAIN_NAME_LENGTH))`; same host-spec maxes on `ManagementDomainSchema`. Do NOT add minimums that tighten current behaviour. Implement the store caps and truncation with the same constants.
- [ ] **Step 5:** `npx vitest run` green. Commit as `fix(url): bound shared-link inputs and domain count/name length`.

### Task 5: Unknown appliance size in a link (audit #3)

**Files:** Modify `src/engine/mgmt/constants.ts` (add export), `src/composables/useUrlState.ts:71-80`. Test: `src/engine/mgmt/constants.test.ts`, `src/composables/useUrlState.limits.test.ts`.

**Interfaces:** Produces: `isValidApplianceSize(category: string, size: string): boolean` in `constants.ts` (true only if `TABLES[category]` exists and has `size`; false for `fleetManager` and unknown categories).

- [ ] **Step 1: Write failing tests:** `isValidApplianceSize('vcenter','medium') === true`; `('vcenter','huge') === false`; `('fleetManager','small') === false`; `('nope','small') === false`. In the limits test: parse a management domain with `overrides: { vcenter: { size: 'huge', nodeCount: 2 }, fleetManager: { size: 'x' } }`; assert `overrides.vcenter` equals `{ nodeCount: 2 }` (size dropped, rest kept), `fleetManager` has no `size`, and `calcManagementFull(parsed, [])` does not throw.
- [ ] **Step 2:** Run both files; expected FAIL.
- [ ] **Step 3:** Implement `isValidApplianceSize`; in the `overrides` schema add a `.transform` that deletes `size` from any entry where `size` is set and `!isValidApplianceSize(category, size)`.
- [ ] **Step 4:** `npx vitest run` green. Commit as `fix(url): drop unknown appliance sizes from shared links`.

### Task 6: Hydrate status, `s=`/`c=` bug, visible rejection notice (audit #1, #6)

**Files:** Modify `src/composables/useUrlState.ts:127`, `src/main.ts:13-25`, `src/stores/uiStore.ts` (flag + return), `src/App.vue` (banner), the four `src/i18n/locales/*.json`. Create `src/composables/useUrlState.hydrate.test.ts`.

**Interfaces:**
- Produces: `type HydrateStatus = 'none' | 'loaded' | 'rejected'`; `hydrateFromUrl(): HydrateStatus` (`none` = no `c` param; `rejected` = decompress/JSON/schema failure); `uiStore.urlLoadFailed: Ref<boolean>`, `uiStore.dismissUrlLoadFailed(): void`; i18n key `url.loadFailed`.

- [ ] **Step 1: Write failing tests** (`hydrate.test.ts`; `vi.stubGlobal('window', { location: { search } })`, `setActivePinia(createPinia())`): no `c` key -> `'none'`; `?c=` (key present, empty value) -> `'rejected'` (use `params.has('c')`, not a truthiness check); `?c=%%%` -> `'rejected'`; `?utm=x&c=<compress('{}')>` -> `'loaded'` and store has 1 domain; `?c=<compress('{"workloadDomains":[{"vmCount":-1}]}')>` -> `'rejected'` and store unchanged. The "landing is not skipped on reject" rule lives in `main.ts` and is covered only by the manual check in Step 5.
- [ ] **Step 2:** Run; expected FAIL (returns void).
- [ ] **Step 3:** Implement the return values in `hydrateFromUrl`. In `main.ts`: `const status = hydrateFromUrl()`; `if (status === 'loaded') { confirmTopology(); dismissLanding() }`; `if (status === 'rejected') ui.urlLoadFailed = true`. Delete the `includes('s=')` check.
- [ ] **Step 4:** Add the flag to `uiStore` (ephemeral, exported in its return). In `App.vue` render the existing `WarningBanner` (`severity="warning"`, message `t('url.loadFailed')`) with a dismiss button while `ui.urlLoadFailed`. Add `url.loadFailed` to all four locale files (en: "The shared link could not be loaded. Default values are shown."; translate for fr/de/it).
- [ ] **Step 5:** `npx vitest run`, `vue-tsc`, `eslint src`, `npm run build` green. Manual: `npm run dev`, open `/?c=garbage` (banner shows, landing shown) and a link from the Share button (landing skipped). Commit as `fix(url): skip landing for shared links and report rejected ones`.

### Task 7: Delete dead code (audit #5)

**Files:** Delete `src/engine/validation.ts`, `src/engine/validation.test.ts`, `src/engine/placeholder.test.ts`. Modify `src/engine/storage.ts:133-272` (remove `calcStorage`), `src/engine/storage.test.ts` (remove only `calcStorage` tests), `src/engine/types.ts` (remove `StorageInputs`/`StorageResult` only if unused). Modify `package.json` (remove `vue-router`, `@types/dompurify`).

- [ ] **Step 1:** Re-grep the whole tree by IDENTIFIER and by import path, with no directory filter (the audit's first grep excluded lines containing `mgmt/` and `workload/`, and `src/engine/mgmt/` and `src/engine/workload/` each have their own `validation.ts`, so a hidden import is possible): `calcStorage`, `validateInputs`, `StorageInputs`, `StorageResult`, `vue-router`, `DEDICATED_MGMT_MIN_HOSTS`, `STRETCH_DEDICATED_MGMT_MIN_HOSTS`, `STRETCH_DEDICATED_MGMT_MIN_HOSTS_EXTERNAL`, `DEDICATED_MGMT_MIN_HOSTS_EXTERNAL`, and `from '\.\./validation'` / `from '\./validation'` / `engine/validation'`. Any non-test, non-self hit means that item stays; report it.
- [ ] **Step 2:** Delete/remove as above; keep `vsanEsaRaidOverhead`, `calcMinHostsForVsanEsa` and the `VSAN_*` constants and their tests untouched. Run `npm uninstall vue-router @types/dompurify`.
- [ ] **Step 3:** `npx vitest run`, `vue-tsc`, `eslint src`, `npm run build` green. Report test-count delta and explain it (only deleted-code tests removed).
- [ ] **Step 4:** Commit as `refactor: remove unused calcStorage, legacy validation and two dependencies`.

### Task 8: Branch housekeeping (before the PR, per project rule)

- [ ] **Step 1:** List local branches merged into `main` (`git branch --merged main`); show the list to the user and delete only those they confirm. Never touch unmerged branches.

### Task 9: Changelog and PR

**Files:** Modify `CHANGELOG.md`.

- [ ] **Step 1:** Add an entry listing audit fixes 1-7 (follow the existing format).
- [ ] **Step 2:** Final full run: `npx vitest run`, `vue-tsc`, `eslint src`, `npm run build`, `npm audit`; paste summary.
- [ ] **Step 3:** Commit `CHANGELOG.md`. Pushing and opening the PR need the user's explicit go at execution time. Then push the branch and open a PR to `main` (do not merge). PR body ends with `🤖 Generated with [Claude Code](https://claude.com/claude-code)`.

---

## Self-review notes
- Spec Track A items map to: #1 and #6 -> Task 6; #2 -> Tasks 3 and 4; #3 -> Task 5; #4 and #7 -> Task 2; #5 -> Task 7. Step 0 = Task 1; housekeeping and PR = Tasks 8 and 9.
- Open calls for the user: `npm ci` approval (Task 1), whether remaining major-bump advisories are acceptable (Task 2), push/PR go (Task 9).
- Reviewed by the advisor before handoff; its Task 3 redesign (engine guard) is incorporated.
- Not in this plan: version support (Track C), accessibility (Track B), ESA multiplier question.
