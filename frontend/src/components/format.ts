// Date helpers

// "2026-12-07" to "7 Dec 2026"
export function formatDate(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value.length === 10 ? `${value}T00:00` : value)
  if (Number.isNaN(date.getTime())) return value
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

// "2026-12-07T13:00" to "7 Dec 2026, 13:00"
export function formatDateTime(value: string | null | undefined): string {
  if (!value) return ''
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return value
  const time = date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  return `${formatDate(value)}, ${time}`
}

// age today from a birth date
export function ageFrom(dob: string): number {
  const birth = new Date(`${dob}T00:00`)
  const today = new Date()
  let age = today.getFullYear() - birth.getFullYear()
  const birthdayPassed =
    today.getMonth() > birth.getMonth() ||
    (today.getMonth() === birth.getMonth() && today.getDate() >= birth.getDate())
  if (!birthdayPassed) age -= 1
  return age
}

// today as "2026-12-09"
export function todayIso(): string {
  return new Date().toLocaleDateString('en-CA')
}
