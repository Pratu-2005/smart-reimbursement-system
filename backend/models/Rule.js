import mongoose from 'mongoose'

const ruleSchema = new mongoose.Schema(
  {
    companyId: { type: mongoose.Schema.Types.ObjectId, ref: 'Company', required: true, unique: true },
    type: {
      type: String,
      enum: ['percentage', 'specific', 'hybrid'],
      required: true,
    },
    /** Minimum % of approvals required (for percentage / hybrid percentage leg) */
    threshold: { type: Number, min: 0, max: 100, default: 100 },
    specialApprover: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
    /**
     * If true, only the approver matching expense.currentStepOrder may act until advanced.
     * If false, any pending approver may act (useful with percentage rules).
     */
    sequentialMode: { type: Boolean, default: true },
  },
  { timestamps: true }
)

export default mongoose.model('Rule', ruleSchema)
