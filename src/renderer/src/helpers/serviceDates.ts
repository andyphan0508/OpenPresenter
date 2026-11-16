const pad = (n: number) => String(n).padStart(2, '0')

// Next Sunday on or after `from` (today if it is Sunday).
export function nextSunday(from: Date): Date {
  const d = new Date(from.getFullYear(), from.getMonth(), from.getDate())
  d.setDate(d.getDate() + ((7 - d.getDay()) % 7))
  return d
}

export const formatDate = (d: Date) => `${pad(d.getDate())}/${pad(d.getMonth() + 1)}/${d.getFullYear()}`

export const serviceName = (d: Date) => `Chúa Nhật ${formatDate(d)}`
