import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/requireAdmin";
import connectDB from "@/lib/mongodb";
import Testimonial from "@/models/Testimonial";
import { normalizeTestimonialUrl } from "@/lib/testimonialsSeed";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid testimonial ID" }, { status: 400 });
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
    const updated = await Testimonial.findByIdAndUpdate(
      id,
      {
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
      },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, testimonial: updated });
  } catch (error) {
    console.error("Failed to update testimonial:", error);
    return NextResponse.json(
      { error: "Failed to update testimonial." },
      { status: 500 }
    );
  }
}

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid testimonial ID" }, { status: 400 });
  }

  try {
    const body = await request.json();
    await connectDB();

    const updated = await Testimonial.findByIdAndUpdate(
      id,
      { isActive: Boolean(body.isActive) },
      { new: true }
    ).lean();

    if (!updated) {
      return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
    }

    return NextResponse.json({ success: true, testimonial: updated });
  } catch (error) {
    console.error("Failed to toggle testimonial status:", error);
    return NextResponse.json(
      { error: "Failed to update status." },
      { status: 500 }
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { id } = await params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return NextResponse.json({ error: "Invalid testimonial ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const deleted = await Testimonial.findByIdAndDelete(id).lean();
    if (!deleted) {
      return NextResponse.json({ error: "Testimonial not found" }, { status: 404 });
    }
    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("Failed to delete testimonial:", error);
    return NextResponse.json(
      { error: "Failed to delete testimonial." },
      { status: 500 }
    );
  }
}

