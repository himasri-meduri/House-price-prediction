import mongoose from 'mongoose';

// Define the schema for storing property price estimates
const estimateSchema = new mongoose.Schema(
  {
    // Store the ID of the user who created the estimate
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },

    // Store the city where the property is located
    city: { type: String, required: true },

    // Store the locality or area name
    locality: { type: String, required: true },

    // Store the property's PIN code (optional)
    pinCode: { type: String, default: '' },

    // Store the total area of the property
    area: { type: Number, required: true },

    // Store the number of bedrooms
    bedrooms: { type: Number, required: true },

    // Store the number of bathrooms
    bathrooms: { type: Number, required: true },

    // Store the number of floors (default is 1)
    floors: { type: Number, default: 1 },

    // Store the type of property
    propertyType: { type: String, required: true },

    // Store the age of the property in years
    age: { type: Number, default: 0 },

    // Store the furnishing status of the property
    furnishing: { type: String, default: 'Semi-furnished' },

    // Store the available parking type
    parking: { type: String, default: 'Car' },

    // Store the list of amenities available in the property
    amenities: { type: [String], default: [] },

    // Store the machine learning model used for estimation
    model: { type: String, default: 'Gradient' },

    // Store the estimated price of the property
    estimatedPrice: { type: Number, required: true },
    balconies: { type: Number, default: 0 },
    hasGarden: { type: Boolean, default: false },
    // Indicate whether the estimate is saved by the user
    saved: { type: Boolean, default: false },
  },

  // Automatically add createdAt and updatedAt timestamps
  { timestamps: true }
);

// Create and export the Estimate model using the defined schema
export default mongoose.model('Estimate', estimateSchema);