import mongoose from 'mongoose';
import cleanJSON from './toJSON.js';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    currency: { type: String, default: 'PKR' },
    demo: { type: Boolean, default: false },
  },
  { timestamps: true },
);
userSchema.plugin(cleanJSON);

export default mongoose.model('User', userSchema);
