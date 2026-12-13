import mongoose from 'mongoose';
import cleanJSON from './toJSON.js';

const billSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 60 },
    amount: { type: Number, required: true, min: 0.01 },
    category: { type: String, required: true },
    due: { type: String, required: true, match: /^\d{4}-\d{2}-\d{2}$/ },
    rec: { type: String, enum: ['none', 'weekly', 'monthly', 'yearly'], default: 'none' },
    paid: { type: Boolean, default: false },
  },
  { timestamps: true },
);
billSchema.plugin(cleanJSON);

export default mongoose.model('Bill', billSchema);
