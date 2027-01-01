// Formatting for the CRM's pages: the signed-in user's initials in the top
// bar. Everything else on the pages is drawn by Rough Features.

const initials = (name: string): string =>
  name
    .split(' ')
    .map((part) => part[0] ?? '')
    .join('')
    .slice(0, 2)
    .toUpperCase()

export { initials }
