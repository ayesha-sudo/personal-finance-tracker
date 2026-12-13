import mongoose from 'mongoose';

// One budget document per user: a monthly total plus optional per-category limits.
const budgetSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, unique: true },
  monthly: { type: Number, default: 0, min: 0 },
  cats: { type: Object, default: {} },
});

export const budgetToJSON = (doc) => ({ monthly: doc?.monthly || 0, cats: doc?.cats || {} });

export default mongoose.model('Budget', budgetSchema);
