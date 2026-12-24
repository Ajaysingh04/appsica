import mongoose, { Schema, models, model } from "mongoose";

const ThankYouLogSchema = new Schema(
  {
    recipientEmail: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
      index: true,
    },
    recipientName: { type: String, required: true, trim: true },
    projectId: { type: Schema.Types.ObjectId, ref: "Project", required: false },
    projectTitle: { type: String, default: "", trim: true },
    subject: { type: String, required: true, trim: true },
    customMessage: { type: String, default: "" },
    sentByAdmin: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

ThankYouLogSchema.index({ recipientEmail: 1, projectTitle: 1, createdAt: -1 });

export default models.ThankYouLog || model("ThankYouLog", ThankYouLogSchema);

