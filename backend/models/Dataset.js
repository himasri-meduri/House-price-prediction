import mongoose from 'mongoose';

const datasetSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },          // Original name, e.g. housing.csv
    storedName: { type: String, required: true },    // File inside ml/datasets/
    records: { type: Number, required: true },
    columns: { type: [String], default: [] },
    uploadedAt: { type: Date, default: Date.now },
    active: { type: Boolean, default: false },
  },
  { timestamps: true }
);

export default mongoose.model('Dataset', datasetSchema);