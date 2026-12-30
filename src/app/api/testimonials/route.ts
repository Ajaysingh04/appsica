import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import Testimonial from "@/models/Testimonial";
import { ensureDefaultTestimonialsSeeded } from "@/lib/testimonialsSeed";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    await connectDB();
    await ensureDefaultTestimonialsSeeded();

    const testimonials = await Testimonial.find({ isActive: true })
      .sort({ order: 1, createdAt: -1 })
      .lean();

    return NextResponse.json({
      success: true,
      testimonials,
    });
  } catch (error) {
    console.error("Failed to fetch public testimonials:", error);
    return NextResponse.json(
      { success: false, error: "Failed to load testimonials." },
      { status: 500 }
    );
  }
}
