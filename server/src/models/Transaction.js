import mongoose from 'mongoose';
import cleanJSON from './toJSON.js';

const transactionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    type: { type: String, enum: ['income', 'expense'], required: true },
    category: { type: String, required: true },
    amount: { type: Number, required: true, min: 0.01 },
    date: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    desc: { type: String, default: '', maxlength: 120 },
  },
  { timestamps: true },
);
transactionSchema.index({ user: 1, date: -1 });
transactionSchema.plugin(cleanJSON);

export default mongoose.model('Transaction', transactionSchema);
