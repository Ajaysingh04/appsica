import mongoose, { Schema, models, model } from "mongoose";

const PortfolioLikeSchema = new Schema(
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
    projectId: {
      type: Schema.Types.ObjectId,
      ref: "Project",
      required: true,
      index: true,
    },
  },
  { timestamps: true }
);

// Prevent duplicate likes per authenticated user OR per guest visitor
PortfolioLikeSchema.index(
  { userId: 1, projectId: 1 },
  {
    unique: true,
    partialFilterExpression: { userId: { $type: "objectId" } },
  }
);
PortfolioLikeSchema.index(
  { visitorId: 1, projectId: 1 },
  {
    unique: true,
    partialFilterExpression: { visitorId: { $type: "string" } },
  }
);
PortfolioLikeSchema.index({ projectId: 1, createdAt: -1 });
PortfolioLikeSchema.index({ createdAt: -1 });

export default models.PortfolioLike || model("PortfolioLike", PortfolioLikeSchema);
