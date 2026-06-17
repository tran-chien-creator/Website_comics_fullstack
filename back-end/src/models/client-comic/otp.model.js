import mongoose from "mongoose";

const otpSchema = new mongoose.Schema({
  email: {
    type: String,
    required: true,
  },
  otp: {
    type: String,
    required: true,
  },
  expireAt: {
    type: Date,
    required: true,
  },
});

// tự xóa khi hết hạn
otpSchema.index({ expireAt: 1 }, { expireAfterSeconds: 0 });

const OTP = mongoose.model("OTPs", otpSchema);
export default OTP;
