import mongoose, { Schema, Document, Model } from "mongoose";

export interface ITestimonial extends Document {
  name: string;
  position: string;
  city?: string;
  review: string;
  rating: number;
  avatarUrl?: string;
  projectUrl?: string;
  playStoreUrl?: string;
  appStoreUrl?: string;
  isActive: boolean;
  order: number;
  createdAt: Date;
  updatedAt: Date;
}

const TestimonialSchema = new Schema<ITestimonial>(
  {
    name: { type: String, required: true, trim: true },
    position: { type: String, required: true, trim: true },
    city: { type: String, default: "", trim: true },
    review: { type: String, required: true, trim: true },
    rating: { type: Number, default: 5, min: 1, max: 5 },
    avatarUrl: { type: String, default: "", trim: true },
    projectUrl: { type: String, default: "", trim: true },
    playStoreUrl: { type: String, default: "", trim: true },
    appStoreUrl: { type: String, default: "", trim: true },
    isActive: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
  },
  { timestamps: true }
);

if (
  mongoose.models.Testimonial &&
  (!mongoose.models.Testimonial.schema.path("playStoreUrl") ||
    !mongoose.models.Testimonial.schema.path("appStoreUrl") ||
    !mongoose.models.Testimonial.schema.path("city"))
) {
  delete mongoose.models.Testimonial;
}

const Testimonial: Model<ITestimonial> =
  mongoose.models.Testimonial ||
  mongoose.model<ITestimonial>("Testimonial", TestimonialSchema);

export default Testimonial;

