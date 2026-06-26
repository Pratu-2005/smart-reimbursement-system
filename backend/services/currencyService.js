/**
 * Uses https://api.exchangerate-api.com/v4/latest/{base}
 * rates[target] = units of target per 1 base unit.
 */
const BASE_URL = 'https://api.exchangerate-api.com/v4/latest'

export async function convertAmount(amount, fromCurrency, toCurrency) {
  const from = fromCurrency.toUpperCase()
  const to = toCurrency.toUpperCase()
  if (from === to) return round2(amount)

  const res = await fetch(`${BASE_URL}/${from}`)
  if (!res.ok) {
    throw new Error(`Currency API error: ${res.status}`)
  }
  const data = await res.json()
  const rate = data.rates?.[to]
  if (rate == null) {
    throw new Error(`No exchange rate for ${from} → ${to}`)
  }
  return round2(amount * rate)
}

function round2(n) {
  return Math.round(n * 100) / 100
}
