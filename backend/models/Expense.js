import mongoose from 'mongoose'

const expenseSchema = new mongoose.Schema(
  {
    userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true },
    amount: { type: Number, required: true, min: 0 },
    currency: { type: String, required: true, uppercase: true },
    convertedAmount: { type: Number, required: true },
    category: { type: String, required: true, trim: true },
    description: { type: String, default: '', trim: true },
    date: { type: Date, required: true },
    receiptUrl: { type: String, default: null },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    /** Active step for sequential workflows (1-based); null when finished or parallel */
    currentStepOrder: { type: Number, default: 1 },
    rejectComment: { type: String, default: null },
    ocrMeta: {
      amount: { type: String, default: null },
      date: { type: String, default: null },
      merchant: { type: String, default: null },
    },
  },
  { timestamps: true }
)

expenseSchema.index({ companyId: 1, userId: 1, createdAt: -1 })

export default mongoose.model('Expense', expenseSchema)
