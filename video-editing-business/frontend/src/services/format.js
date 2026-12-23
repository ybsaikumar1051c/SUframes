const SYMBOLS = { INR: '₹', USD: '$', EUR: '€', GBP: '£', AED: 'AED ', AUD: 'A$', CAD: 'C$', SGD: 'S$' }

export function currencySymbol(currency = 'INR') {
  return SYMBOLS[currency] ?? `${currency} `
}

export function formatPrice(amount, currency = 'INR') {
  const n = Number(amount)
  if (!Number.isFinite(n)) return '—'
  try {
    return new Intl.NumberFormat(currency === 'INR' ? 'en-IN' : 'en-US', {
      style: 'currency',
      currency,
      maximumFractionDigits: currency === 'INR' || n % 1 === 0 ? 0 : 2,
    }).format(n)
  } catch {
    return `${currencySymbol(currency)}${n.toLocaleString()}`
  }
}

export function formatDate(value, opts = { day: 'numeric', month: 'short', year: 'numeric' }) {
  if (!value) return '—'
  const dt = new Date(value)
  return Number.isNaN(dt.getTime()) ? '—' : dt.toLocaleDateString('en-IN', opts)
}

export function formatDateTime(value) {
  return formatDate(value, { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' })
}

export const ENQUIRY_STATUSES = ['new', 'contacted', 'quotation_sent', 'in_progress', 'completed', 'cancelled']
export const ORDER_STATUSES = ['pending', 'in_progress', 'review', 'revision', 'completed', 'delivered', 'cancelled']

export function statusLabel(status = '') {
  return status.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase())
}

export function whatsappLink(number, message = '') {
  const digits = String(number || '').replace(/\D/g, '')
  if (!digits) return null
  return `https://wa.me/${digits}${message ? `?text=${encodeURIComponent(message)}` : ''}`
}
