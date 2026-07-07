export function nanoid(size = 21): string {
  const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789_-'
  let result = ''
  const randomValues = new Uint8Array(size)
  crypto.getRandomValues(randomValues)
  for (let i = 0; i < size; i++) {
    result += chars[randomValues[i] & 63]
  }
  return result
}
