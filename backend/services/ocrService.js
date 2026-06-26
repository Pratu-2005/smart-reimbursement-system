import Tesseract from 'tesseract.js'
import fs from 'fs'

/**
 * Extract amount, ISO-like date, merchant from OCR text using light heuristics.
 */
function parseReceiptText(text) {
  const lines = text.split(/\r?\n/).map((l) => l.trim()).filter(Boolean)
  const merchant = lines[0] || null

  let amount = null
  const amountMatch = text.match(/(\d+[.,]\d{2})\s*(USD|EUR|GBP|INR)?/i) || text.match(/\$\s*(\d+[.,]\d{2})/)
  if (amountMatch) {
    amount = amountMatch[1]?.replace(',', '.') ?? amountMatch[1]
  }

  let date = null
  const dateMatch = text.match(/(\d{4}[-/]\d{2}[-/]\d{2})|(\d{1,2}[-/]\d{1,2}[-/]\d{2,4})/)
  if (dateMatch) {
    date = dateMatch[0]
  }

  return { amount, date, merchant }
}

/**
 * Runs Tesseract on image; on failure returns simulated extraction.
 */
export async function extractReceiptData(filePath) {
  try {
    if (!filePath || !fs.existsSync(filePath)) {
      return simulateOcr()
    }
    const {
      data: { text },
    } = await Tesseract.recognize(filePath, 'eng', { logger: () => {} })
    const parsed = parseReceiptText(text)
    if (parsed.amount || parsed.merchant) {
      return { ...parsed, rawSnippet: text.slice(0, 500) }
    }
    return { ...simulateOcr(), note: 'OCR low confidence — using simulated values' }
  } catch {
    return { ...simulateOcr(), note: 'OCR failed — simulated values' }
  }
}

function simulateOcr() {
  return {
    amount: '42.50',
    date: new Date().toISOString().slice(0, 10),
    merchant: 'Sample Merchant (simulated)',
  }
}
