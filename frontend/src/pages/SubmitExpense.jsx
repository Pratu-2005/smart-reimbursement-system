import { useRef, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ImagePlus, Loader2, Sparkles } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { useToast } from '../context/ToastContext'
import { createExpenseRequest, isUsingMock } from '../services/api'

const CURRENCIES = ['USD', 'EUR', 'GBP', 'INR', 'JPY']
const CATEGORIES = ['Travel', 'Meals', 'Lodging', 'Supplies', 'Software', 'Other']

export default function SubmitExpense() {
  const { user } = useAuth()
  const { showToast } = useToast()
  const navigate = useNavigate()
  const fileInputRef = useRef(null)

  const [amount, setAmount] = useState('')
  const [currency, setCurrency] = useState('USD')
  const [category, setCategory] = useState('')
  const [description, setDescription] = useState('')
  const [date, setDate] = useState(() => new Date().toISOString().slice(0, 10))
  const [receiptPreview, setReceiptPreview] = useState(null)
  const [receiptFile, setReceiptFile] = useState(null)
  const [ocrBusy, setOcrBusy] = useState(false)
  const [submitting, setSubmitting] = useState(false)

  function onFileChange(e) {
    const file = e.target.files?.[0]
    if (!file || !file.type.startsWith('image/')) {
      setReceiptPreview(null)
      setReceiptFile(null)
      return
    }
    setReceiptFile(file)
    const reader = new FileReader()
    reader.onload = () => {
      setReceiptPreview(reader.result)

      if (!isUsingMock()) {
        return
      }

      setOcrBusy(true)
      setTimeout(() => {
        setDescription((d) =>
          d.trim()
            ? d
            : 'Detected: merchant line items — please verify amount and category.'
        )
        setCategory((c) => c || 'Meals')
        setAmount((a) => a || '42.50')
        setOcrBusy(false)
        showToast('Receipt scanned — fields auto-filled (mock)', 'success')
      }, 900)
    }
    reader.readAsDataURL(file)
  }

  async function handleSubmit(e) {
    e.preventDefault()
    setSubmitting(true)
    try {
      await createExpenseRequest(user, {
        amount,
        currency,
        category,
        description,
        date,
        receiptFile: receiptFile || undefined,
      })
      showToast('Expense submitted successfully', 'success')
      setAmount('')
      setDescription('')
      setCategory('')
      setReceiptPreview(null)
      setReceiptFile(null)
      if (fileInputRef.current) fileInputRef.current.value = ''
      navigate('/dashboard')
    } catch (err) {
      showToast(err.message || 'Could not submit expense', 'error')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-8">
      <div>
        <h2 className="text-2xl font-semibold text-slate-900">Submit an expense</h2>
        <p className="mt-1 text-slate-600">
          {isUsingMock()
            ? 'Add details and attach a receipt. Mock mode simulates OCR on your device.'
            : 'Add details and attach a receipt. OCR runs on the server when you submit.'}
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm md:p-8"
      >
        <div className="grid gap-5 sm:grid-cols-2">
          <label className="block text-sm font-medium text-slate-700 sm:col-span-1">
            Amount
            <input
              type="number"
              step="0.01"
              min="0"
              required
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-1">
            Currency
            <select
              value={currency}
              onChange={(e) => setCurrency(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              {CURRENCIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Category
            <select
              required
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            >
              <option value="">Select category</option>
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Description
            <textarea
              required
              rows={3}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
              placeholder="What was this expense for?"
            />
          </label>
          <label className="block text-sm font-medium text-slate-700 sm:col-span-2">
            Date
            <input
              type="date"
              required
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="mt-1.5 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-slate-900 shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </label>
        </div>

        <div className="mt-6">
          <p className="text-sm font-medium text-slate-700">Receipt</p>
          <label className="mt-2 flex cursor-pointer flex-col items-center justify-center rounded-2xl border-2 border-dashed border-slate-200 bg-slate-50/80 px-4 py-10 transition hover:border-indigo-300 hover:bg-indigo-50/30">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              className="hidden"
              onChange={onFileChange}
            />
            {receiptPreview ? (
              <img
                src={receiptPreview}
                alt="Receipt preview"
                className="max-h-56 rounded-lg object-contain shadow-md"
              />
            ) : (
              <>
                <ImagePlus className="h-10 w-10 text-slate-400" />
                <span className="mt-2 text-sm font-medium text-slate-700">
                  Drop an image or click to upload
                </span>
                <span className="mt-1 text-xs text-slate-500">Optional — PNG, JPG</span>
              </>
            )}
          </label>
          {ocrBusy && (
            <p className="mt-2 flex items-center gap-2 text-sm text-indigo-600">
              <Sparkles className="h-4 w-4 animate-pulse" />
              Simulating OCR…
            </p>
          )}
        </div>

        <div className="mt-8 flex flex-wrap items-center gap-3">
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-2.5 text-sm font-semibold text-white shadow-md hover:bg-indigo-700 disabled:opacity-70"
          >
            {submitting ? (
              <>
                <Loader2 className="h-4 w-4 animate-spin" />
                {isUsingMock() ? 'Submitting…' : 'Uploading & processing…'}
              </>
            ) : (
              'Submit expense'
            )}
          </button>
          <Link
            to="/expenses"
            className="text-sm font-medium text-slate-600 hover:text-slate-900"
          >
            View history
          </Link>
        </div>
      </form>
    </div>
  )
}
