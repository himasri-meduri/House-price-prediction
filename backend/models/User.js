import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, required: true, unique: true, lowercase: true },
    password: { type: String, required: true },
    phone: { type: String, default: '' },
    preferredCity: { type: String, default: 'Vijayawada' },
    address: { type: String, default: '' },
    addressLine: { type: String, default: '' },
    city: { type: String, default: '' },
    state: { type: String, default: 'Andhra Pradesh, India' },
    avatar: { type: String, default: '' },
    pinCode: { type: String, default: '' },
    propertyInterest: { type: String, default: 'Apartment / Independent House' },
    bio: {
      type: String,
      default:
        'Looking to estimate and track property valuations, with a focus on apartment and independent house pricing.',
    },
    role: {
      type: String,
      enum: ['user', 'admin'],
      default: 'user',
      lowercase: true,
    },
  },
  { timestamps: true }
);

export default mongoose.model('User', userSchema);