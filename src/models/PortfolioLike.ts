import mongoose, { Schema, models, model } from "mongoose";

const PortfolioLikeSchema = new Schema(
  {
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate likes from the same user on the same project
PortfolioLikeSchema.index({ userId: 1, projectId: 1 }, { unique: true });
PortfolioLikeSchema.index({ projectId: 1, createdAt: -1 });
PortfolioLikeSchema.index({ createdAt: -1 });

export default models.PortfolioLike || model("PortfolioLike", PortfolioLikeSchema);

