import mongoose from 'mongoose';

// Define the schema for storing user account details
const userSchema = new mongoose.Schema(
  {
    // Store the user's full name
    name: { type: String, required: true },

    // Store the user's email (must be unique and converted to lowercase)
    email: { type: String, required: true, unique: true, lowercase: true },

    // Store the user's password
    password: { type: String, required: true },

    // Store the user's phone number (optional)
    phone: { type: String, default: '' },

    // Store the user's preferred city
    preferredCity: { type: String, default: 'Vijayawada' },

    // Store the user's complete address
    address: { type: String, default: '' },

    // Store the user's address line
    addressLine: { type: String, default: '' },

    // Store the user's city
    city: { type: String, default: '' },

    // Store the user's state
    state: { type: String, default: 'Andhra Pradesh, India' },

    // Store the user's profile picture URL
    avatar: { type: String, default: '' },

    // Store the user's PIN code
    pinCode: { type: String, default: '' },

    // Store the type of property the user is interested in
    propertyInterest: { type: String, default: 'Apartment / Independent House' },

    // Store a short description about the user's property interests
    bio: {
      type: String,
      default:
        'Looking to estimate and track property valuations, with a focus on apartment and independent house pricing.',
    },

    // Define the user's role with only user or admin options
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      lowercase: true,
    },
  },

  // Automatically add createdAt and updatedAt timestamps
  { timestamps: true }
);

// Create and export the User model using the defined schema
export default mongoose.model('User', userSchema);