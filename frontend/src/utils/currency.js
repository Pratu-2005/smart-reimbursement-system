/** Mock FX to USD for display on approvals */
const TO_USD = {
  USD: 1,
  EUR: 1.08,
  GBP: 1.27,
  INR: 0.012,
  JPY: 0.0067,
}

export function convertToUsd(amount, currency) {
  const rate = TO_USD[currency] ?? 1
  return amount * rate
}

export function formatMoney(value, currency = 'USD') {
  try {
    return new Intl.NumberFormat('en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: 2,
    }).format(value)
  } catch {
    return `${currency} ${value?.toFixed?.(2) ?? value}`
  }
}
