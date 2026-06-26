import mongoose from 'mongoose'

const approvalSchema = new mongoose.Schema(
  {
    expenseId: { type: mongoose.Schema.Types.ObjectId, ref: 'Expense', required: true },
    approverId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    status: {
      type: String,
      enum: ['pending', 'approved', 'rejected'],
      default: 'pending',
    },
    comments: { type: String, default: '' },
    stepOrder: { type: Number, required: true },
  },
  { timestamps: true }
)

approvalSchema.index({ expenseId: 1, stepOrder: 1 }, { unique: true })
approvalSchema.index({ expenseId: 1, approverId: 1 })

export default mongoose.model('Approval', approvalSchema)
