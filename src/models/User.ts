import mongoose, { Schema, models, model } from "mongoose";

const UserSchema = new Schema(
  {
    name: { type: String, required: true, trim: true },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: { type: String, required: false, default: "" },
    provider: { type: String, default: "credentials", enum: ["credentials", "google", "github"] },
    role: { type: String, default: "user", enum: ["user"] },
    avatar: { type: String, default: "" },
  },
  { timestamps: true }
);

export default models.User || model("User", UserSchema);
