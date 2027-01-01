import mongoose from 'mongoose';

const activitySchema = new mongoose.Schema(
  {
    type: {
      type: String,
      required: true,
      enum: [
        'user_registered',
        'user_login',
        'prediction_created',
        'dataset_uploaded',
        'dataset_deleted',
        'dataset_activated',
        'model_trained',
        'model_activated',
      ],
    },
    message: { type: String, required: true },
    actor: { type: String, default: 'System' },
    detail: { type: String, default: '' },
    meta: { type: mongoose.Schema.Types.Mixed, default: {} },
  },
  { timestamps: true }
);

activitySchema.index({ createdAt: -1 });

export default mongoose.model('Activity', activitySchema);