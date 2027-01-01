// Formatting for the CRM's pages. Dates are YYYY-MM-DD strings and render in
// UTC, so the Worker and the browser agree.

const dollars = new Intl.NumberFormat('en-US', {
  style: 'currency',
  currency: 'USD',
  maximumFractionDigits: 0,
})

const money = (amount: number): string => dollars.format(amount)

const shortDate = new Intl.DateTimeFormat('en-US', {
  month: 'short',
  day: 'numeric',
  timeZone: 'UTC',
})

const day = (value: string): string => shortDate.format(new Date(value))

const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()

export { day, initials, money }
