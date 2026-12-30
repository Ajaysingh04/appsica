import connectDB from "@/lib/mongodb";
import Testimonial from "@/models/Testimonial";

export const defaultTestimonialsSeed = [
  {
    name: "Michael Harrison",
    position: "E-Commerce Platform",
    review:
      "Appsica delivered our project flawlessly and ahead of schedule. Their technical expertise is truly unmatched.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=150&q=80",
    projectUrl: "",
    playStoreUrl: "",
    appStoreUrl: "",
    isActive: true,
    order: 1,
  },
  {
    name: "Sarah Jenkins",
    position: "Fintech Mobile App",
    review:
      "Incredible communication and a top-notch end product. Our app's performance skyrocketed after their work.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=150&q=80",
    projectUrl: "",
    playStoreUrl: "",
    appStoreUrl: "",
    isActive: true,
    order: 2,
  },
  {
    name: "David Cooper",
    position: "Healthcare Dashboard",
    review:
      "They built a highly scalable infrastructure for us. Fast, reliable, and exactly what our team needed.",
    rating: 5,
    avatarUrl:
      "https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=150&q=80",
    projectUrl: "",
    playStoreUrl: "",
    appStoreUrl: "",
    isActive: true,
    order: 3,
  },
];

export async function ensureDefaultTestimonialsSeeded() {
  await connectDB();
  const count = await Testimonial.countDocuments();
  if (count === 0) {
    await Testimonial.insertMany(defaultTestimonialsSeed);
  }
}

export function normalizeTestimonialUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) return "";
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  return `https://${trimmed}`;
}

