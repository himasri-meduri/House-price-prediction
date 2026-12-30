import mongoose from 'mongoose';

const feedbackSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    estimate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Estimate',
      default: null,
    },
    rating: {
      type: String,
      enum: ['Too low', 'About right', 'Too high'],
      default: 'About right',
    },
    comment: { type: String, default: '' },
  },
  { timestamps: true }
);

export default mongoose.model('Feedback', feedbackSchema);