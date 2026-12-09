import type { ManagementDomainConfig, VcfVersion } from '@/engine/mgmt/types'

/**
 * Rows describing the 9.1.2 VCFMS overhead inputs (log management, real-time
 * metrics) for the Markdown and PPTX exports. Empty for 9.1.0: those inputs
 * do not apply there.
 */
export function vcfmsExportRows(
  cfg: Pick<ManagementDomainConfig, 'vcfmsLogs' | 'vcfmsLogReplicas' | 'vcfmsRtm'>,
  version: VcfVersion,
  t: (key: string) => string,
): Array<{ label: string; value: string }> {
  if (version !== '9.1.2') return []
  const logs = cfg.vcfmsLogs ?? 'exclude'
  return [
    { label: t('export.vcfmsLogs'), value: logs === 'exclude' ? t('mgmt.vcfmsOverhead.logsOff') : logs },
    ...(logs === 'exclude' ? [] : [{ label: t('export.vcfmsLogReplicas'), value: String(cfg.vcfmsLogReplicas ?? 3) }]),
    { label: t('export.vcfmsRtm'), value: t(cfg.vcfmsRtm ? 'export.yes' : 'export.no') },
  ]
}
