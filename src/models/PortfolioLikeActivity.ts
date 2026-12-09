import mongoose, { Schema, models, model } from "mongoose";

const PortfolioLikeActivitySchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: false,
      index: true,
    },
    visitorId: {
      type: String,
      required: false,
      trim: true,
      index: true,
    },
    isAuthenticated: {
      type: Boolean,
      default: false,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
    userName: { type: String, required: true, trim: true },
    userEmail: { type: String, required: true, lowercase: true, trim: true },
    projectTitle: { type: String, required: true, trim: true },
    projectSlug: { type: String, required: true, trim: true },
    action: {
      type: String,
      required: true,
      enum: ["liked", "unliked"],
      index: true,
    },
  },
  { timestamps: true }
);

PortfolioLikeActivitySchema.index({ createdAt: -1 });
PortfolioLikeActivitySchema.index({ projectId: 1, createdAt: -1 });
PortfolioLikeActivitySchema.index({ userId: 1, createdAt: -1 });

export default models.PortfolioLikeActivity ||
  model("PortfolioLikeActivity", PortfolioLikeActivitySchema);
