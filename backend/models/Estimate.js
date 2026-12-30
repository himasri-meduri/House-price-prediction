import mongoose from 'mongoose';

const estimateSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    city: { type: String, required: true },
    locality: { type: String, required: true },
    pinCode: { type: String, default: '' },
    area: { type: Number, required: true },
    bedrooms: { type: Number, required: true },
    bathrooms: { type: Number, required: true },
    floors: { type: Number, default: 1 },
    propertyType: { type: String, required: true },
    age: { type: Number, default: 0 },
    furnishing: { type: String, default: 'Semi-furnished' },
    parking: { type: String, default: 'Car' },
    amenities: { type: [String], default: [] },
    model: { type: String, default: 'Gradient' },
    estimatedPrice: { type: Number, required: true },
    saved: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Estimate', estimateSchema);