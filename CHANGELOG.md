# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Fixed

- 9.1.2 Supervisor node count is 1 or 3 only: a typed 2 (or any value from 2 up) is sized as 3 nodes.

### Added (follow-ups to the 9.1.2 worker model)

- Markdown and PPTX exports list the log management size, replicas and real-time metrics inputs when the version is 9.1.2.
- Hint when the profile still counts vRLI in 9.1.2 (it does not exist there) and log management is off.
- Note under the appliance table that the VCF Services worker disk includes the runtime volume.

### Accessibility

- Keyboard and screen-reader pass: every form control is named (labels, fieldsets, `aria-pressed` on toggle buttons); domain tabs follow the tab pattern (arrows, Home/End, F2 to rename); confirmations use a native `<dialog>` and `window.confirm` is gone; visible focus rings; stepper exposes `aria-current`; warnings use `role=status` (errors keep `alert`); tables have captions and column scopes; charts expose a text alternative with their numbers.

### Added

- VCF version selector (9.1.0 or 9.1.2) in the topology step. 9.1.2 uses the new vCenter, Automation, vRNI and SSP sizes from workbook v1.9.1.200. Share links carry the version; links made before this change load as 9.1.0 (their management sizing still changes through the VCFMS worker update below).

### Changed

- 9.1.2 adds the Management Domain Supervisor (Tiny to Xlarge, 1 or 3 nodes) and the vDefend/AVI Licensing Hub (6 vCPU, 12 GB, 256 GB) as optional appliances, excluded by default and ignored for 9.1.0. In 9.1.2 the cloud ransomware recovery and cross-cloud mobility solutions are hidden and not sized (the workbook dropped them); their stored values return when you switch back to 9.1.0. Fleet Disaster Recovery is not modelled: its workbook sheet has deployment values only, no sizing.

- 9.1.2 VCFMS workers follow the 9.1.2 workbook (v1.9.1.200): per-node CPU/RAM/disk by deployment model and size, and a node count driven by Day-N overhead. New inputs (9.1.2 only, default off): log management (size and replicas, 1-19) and real-time metrics. The vRLI appliance is hidden in 9.1.2 because log management now runs on the workers. Verified against 56 workbook scenarios recalculated in LibreOffice. 9.1.0 results do not change.

- VCFMS worker tier follows the workbook: 3 nodes in Simple mode, and in HA/Stretch 3 (Small, Medium) or 4 (Large). It no longer fans out from 1. Each worker tier also carries its runtime data volume (Small 2600 / Medium 3000 / Large 3702 GB), which adds storage demand: the Standard Simple management domain now sizes to 6 hosts (was 4). Uses the 9.1.0 workbook (v1.9.1.001) values (9.1.0). 9.1.2 has its own model (see above).
- vSAN ESA RAID-5 multiplier unchanged (1.5x at 3-5 hosts, 1.25x from 6): Broadcom KB 405876, 463825 and 444255 confirm 4+1 at 6 hosts, so the workbook's ">=7" is not adopted.

### Fixed

- Shared links (`?c=`) now skip the landing page: `main.ts` tested for `s=` instead of `c=`.
- A shared link that cannot be loaded (empty, corrupt, or failing validation) shows a dismissible notice instead of silently loading defaults.
- Shared-link inputs are bounded (VM count, per-VM sizes, host specs, 50 domains max, names truncated to 64 characters) and unknown appliance sizes are dropped, so a crafted link can no longer crash or freeze the app.
- Absurd sizes (for example a typo in the VM count) no longer build millions of cluster rows: past 1000 clusters per site the per-cluster list is skipped, cluster counts stay exact, and an error explains the size is not realistic.

### Changed

- Build tools (`vite`, `tailwindcss`, `@tailwindcss/*`, `@vitejs/plugin-vue`) moved to `devDependencies`; expired `image-size` OSV waivers removed.
- `addDomain` / `duplicateDomain` stop at 50 workload domains.

### Removed

- Unused `calcStorage`, legacy `engine/validation.ts` (its two live constants moved to `engine/mgmt/constants.ts`), placeholder test, and the unused `vue-router` and `@types/dompurify` dependencies.

### Security

- Full npm refresh: `source-map-js` 1.2.2 (GHSA-68fv-2mgg-jv7q); `postcss-selector-parser` forced to 7.1.6 under `@tailwindcss/typography` via `overrides` (GHSA-rj75-hqrm-r3gf).

## [3.4.0] - 2026-04-16 -- Step 3 Workload Wizard UX + Dep Refresh

### Added

- External pool capacity slider for FC/NFS storage (10-2000 TiB, default 100) -- users can now configure external array size from the form
- i18n keys `storage.workloadRequired`, `storage.externalPool`, `storage.externalPoolInput` (EN/FR/DE/IT)
- Multi-key auto-correction banner -- all cascading fixes surface as individual bullet items, deduplicated
- Store-level tests (`src/stores/inputStore.test.ts`) covering the full auto-correction cascade
- aria-label on disabled Stretch / vSAN Max buttons combining label + exclusion reason for screen readers

### Changed

- Step 3 form order: Deployment -> Storage -> Host Specs -> Workloads (storageType-driven branches render final shape on first paint)
- `normalizeDomainPatch()` runs the vSAN Max + Stretch rule before the Stretch + Dedup rule so dedup is preserved on the HA-corrected path
- Component prop naming converted to kebab-case (`:domain-id`) matching Vue convention

### Fixed

- DOMPurify moderate severity advisory (GHSA-39q2-94rc-95cp) via `npm audit fix`
- Auto-correction banner no longer overwrites prior messages on multi-field patches

### Dependencies

- marked 15.0.12 -> 18.0.0 (trims trailing blank lines from block tokens, TS 6)
- vite 8.0.3 -> 8.0.8, @vitejs/plugin-vue 6.0.5 -> 6.0.6
- vue-i18n 11.3.0 -> 11.3.2
- @vitest/ui 4.1.2 -> 4.1.4, @types/node 25.5.2 -> 25.6.0, globals 17.4.0 -> 17.5.0, dev-tools group (3)
- actions/upload-pages-artifact 4 -> 5 (deploy workflow)

## [3.3.3] - 2026-04-15 -- FC/NFS Storage Accuracy

### Fixed

- FC/NFS exports no longer show "Storage per host" (irrelevant for external SAN/NAS)
- FC/NFS exports now show "Workload Storage Required" computed from vmCount x avgStorageGbPerVm
- Aggregate totals include total workload storage required (shown only when > 0)

### Added

- `workloadStorageRequiredTiB` field in storage engine for FC/NFS domains
- `totalWorkloadStorageRequiredTiB` in aggregate totals
- ADR-009: Workload Storage Required for FC/NFS Domains
- i18n keys for workload storage labels (EN, FR, DE, IT)

## [3.3.0] - 2026-04-11 -- UX Polish & Export Quality

### Added

- 3-step guided wizard (Topology, Management, Workloads) with click-back navigation
- Landing/intro view for first-time users (bypassed by shared URLs)
- Topology change confirmation dialog -- prevents accidental data loss
- Domain duplication -- copy all 26 configuration fields to a new domain
- Storage units correction -- all fields now use TiB (binary) labels
- FC/NFS external storage pool input (Total Usable Storage Pool TiB)
- Per-domain Chart.js visualizations (Cores, RAM, Storage utilization)
- Chart PNG images embedded in PPTX export slides
- Localized exports -- Markdown and PPTX render in active UI locale (EN/FR/DE/IT)
- In-app Markdown preview panel with DOMPurify XSS sanitization
- Locale loading guard -- export buttons disabled during async locale switch

## [3.1.0] - 2026-04-04 -- Sizing Correctness & Guided Workflow

### Added

- Engine correctness improvements
- Wizard scaffold and state management
- Wizard step content and export accuracy

## [3.0.0] - 2026-03-30 -- Multi-Domain Support

### Added

- Multiple workload domains with per-domain tabs
- Domain types, defaults, and store refactor
- URL state schema refactor for multi-domain
- Per-domain results and aggregate totals
- Multi-domain exports (Markdown + PPTX)

## [2.1.0] - 2026-03-30 -- Export Quality

### Added

- Markdown extraction and enrichment
- Print/PDF CSS overhaul
- PPTX core slides (pptxgenjs)
- PPTX conditional slides (AI/GPU, NVMe, stretch, vSAN Max)

## [2.0.0] - 2026-03-29 -- Architecture Correctness & vSAN Max

### Added

- Foundation engine with pure TypeScript sizing calculations
- Input forms with Pinia state management
- Output charts (Chart.js via vue-chartjs)
- vSAN ESA storage calculations with FTT/RAID selection
- vSAN Max disaggregated storage clusters (5 ReadyNode profiles)
- FC/NFS pass-through storage with host count validation
- AI/GPU workload vGPU memory overhead modeling
- NVMe Memory Tiering support
- Stretch cluster validation with network checklist
- Shareable URLs (lz-string + Zod validation)
- 4 languages: EN, FR-CH, DE-CH, IT-CH

## [1.0.0] - 2026-03-28 -- Initial Release

### Added

- Initial VCF 9.x sizing calculator
