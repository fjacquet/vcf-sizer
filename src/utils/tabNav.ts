/** Index to focus after `key` on tab `current` of `count` tabs (WAI-ARIA tabs pattern). */
export function nextTabIndex(current: number, count: number, key: string): number {
  if (count <= 0) return 0
  switch (key) {
    case 'ArrowRight': return (current + 1) % count
    case 'ArrowLeft': return (current - 1 + count) % count
    case 'Home': return 0
    case 'End': return count - 1
    default: return current
  }
}
