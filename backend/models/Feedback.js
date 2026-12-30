import mongoose from 'mongoose';

// Define the schema for storing user feedback
const feedbackSchema = new mongoose.Schema(
  {
    // Store the ID of the user who submitted the feedback
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },

    // Store the related property estimate ID (optional)
    estimate: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Estimate',
      default: null,
    },

    // Store the user's rating for the estimated property price
    // Only the three specified rating options are allowed
    rating: {
      type: String,
      enum: ['Too low', 'About right', 'Too high'],
      default: 'About right',
    },

    // Store the user's feedback comment (optional)
    comment: { type: String, default: '' },
  },

  // Automatically add createdAt and updatedAt timestamps
  { timestamps: true }
);

// Create and export the Feedback model using the defined schema
export default mongoose.model('Feedback', feedbackSchema);