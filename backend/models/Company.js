import mongoose from 'mongoose'

/**
 * workflowSteps: database-driven approval chain.
 * Each step resolves to a user by role at expense creation time.
 */
const workflowStepSchema = new mongoose.Schema(
  {
    order: { type: Number, required: true },
    role: {
      type: String,
      enum: ['manager', 'admin', 'finance'],
      required: true,
    },
  },
  { _id: false }
)

const companySchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    defaultCurrency: { type: String, required: true, default: 'USD', uppercase: true },
    workflowSteps: {
      type: [workflowStepSchema],
      default: [
        { order: 1, role: 'manager' },
        { order: 2, role: 'admin' },
        { order: 3, role: 'finance' },
      ],
    },
  },
  { timestamps: true }
)

export default mongoose.model('Company', companySchema)
