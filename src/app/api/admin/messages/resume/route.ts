import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/requireAdmin";
import connectDB from "@/lib/mongodb";
import JobApplication from "@/models/JobApplication";
import mongoose from "mongoose";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const { searchParams } = new URL(request.url);
  const applicationId = searchParams.get("applicationId") || "";
  const download = searchParams.get("download") === "1";

  if (!mongoose.Types.ObjectId.isValid(applicationId)) {
    return NextResponse.json({ error: "Invalid application ID" }, { status: 400 });
  }

  try {
    await connectDB();
    const app = await JobApplication.findById(applicationId).lean();
    if (!app || !app.resumeAttachment?.content) {
      return NextResponse.json({ error: "Resume attachment not found" }, { status: 404 });
    }

    const rawBase64 = app.resumeAttachment.content.replace(
      /^data:[^;]+;base64,/,
      ""
    );
    const buffer = Buffer.from(rawBase64, "base64");
    const filename = (app.resumeAttachment.filename || "Candidate_Resume.pdf").replace(
      /["\r\n]/g,
      ""
    );

    const lower = filename.toLowerCase();
    let contentType = "application/pdf";
    if (lower.endsWith(".doc")) contentType = "application/msword";
    else if (lower.endsWith(".docx"))
      contentType =
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document";

    return new NextResponse(buffer, {
      status: 200,
      headers: {
        "Content-Type": contentType,
        "Content-Disposition": `${download ? "attachment" : "inline"}; filename="${filename}"`,
        "Cache-Control": "private, max-age=300",
      },
    });
  } catch (error) {
    console.error("Failed to serve resume attachment:", error);
    return NextResponse.json({ error: "Failed to load resume" }, { status: 500 });
  }
}

