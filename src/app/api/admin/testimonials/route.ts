import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/requireAdmin";
import connectDB from "@/lib/mongodb";
import Testimonial from "@/models/Testimonial";
import {
  ensureDefaultTestimonialsSeeded,
  normalizeTestimonialUrl,
} from "@/lib/testimonialsSeed";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    await ensureDefaultTestimonialsSeeded();

    const testimonials = await Testimonial.find()
      .sort({ isActive: -1, order: 1, createdAt: -1 })
      .lean();
    return NextResponse.json({ success: true, testimonials });
  } catch (error) {
    console.error("Failed to load testimonials:", error);
    return NextResponse.json(
      { error: "Failed to load testimonials." },
      { status: 500 }
    );
  }
}

export async function POST(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const position = String(body.position || "").trim();
    const city = String(body.city || "").trim();
    const review = String(body.review || "").trim();
    const rating = Math.min(5, Math.max(1, Number(body.rating) || 5));
    const avatarUrl = String(body.avatarUrl || "").trim();
    const projectUrl = normalizeTestimonialUrl(String(body.projectUrl || ""));
    const playStoreUrl = normalizeTestimonialUrl(String(body.playStoreUrl || ""));
    const appStoreUrl = normalizeTestimonialUrl(String(body.appStoreUrl || ""));
    const isActive = body.isActive !== undefined ? Boolean(body.isActive) : true;
    const order = Number(body.order) || 0;

    if (!name || !position || !review) {
      return NextResponse.json(
        { error: "Client name, project/role, and feedback text are required." },
        { status: 400 }
      );
    }

    await connectDB();
    const created = await Testimonial.create({
      name,
      position,
      city,
      review,
      rating,
      avatarUrl,
      projectUrl,
      playStoreUrl,
      appStoreUrl,
      isActive,
      order,
    });

    return NextResponse.json({ success: true, testimonial: created }, { status: 201 });
  } catch (error) {
    console.error("Failed to create testimonial:", error);
    return NextResponse.json(
      { error: "Failed to create testimonial." },
      { status: 500 }
    );
  }
}
