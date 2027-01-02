import { NextResponse } from "next/server";
import { requireAdminSession } from "@/lib/requireAdmin";
import connectDB from "@/lib/mongodb";
import ContactMessage from "@/models/ContactMessage";
import JobApplication from "@/models/JobApplication";

export const dynamic = "force-dynamic";

export async function GET() {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    await connectDB();
    const [messages, applications] = await Promise.all([
      ContactMessage.find().sort({ createdAt: -1 }).lean(),
      JobApplication.find(
        {},
        {
          _id: 1,
          email: 1,
          resumeUrl: 1,
          "resumeAttachment.filename": 1,
          createdAt: 1,
        }
      )
        .sort({ createdAt: -1 })
        .lean(),
    ]);

    // Index applications by lowercase email for fast matching without loading PDF bytes
    const appsByEmail = new Map<
      string,
      Array<{
        _id: string;
        resumeUrl?: string;
        filename?: string;
        createdAt: number;
      }>
    >();

    for (const app of applications) {
      const emailKey = String(app.email || "").trim().toLowerCase();
      if (!emailKey) continue;
      const list = appsByEmail.get(emailKey) || [];
      list.push({
        _id: String(app._id),
        resumeUrl: app.resumeUrl || "",
        filename: app.resumeAttachment?.filename || "",
        createdAt: new Date(app.createdAt).getTime(),
      });
      appsByEmail.set(emailKey, list);
    }

    const enriched = messages.map((msg) => {
      const emailKey = String(msg.email || "").trim().toLowerCase();
      const candidates = appsByEmail.get(emailKey);
      if (!candidates || candidates.length === 0) {
        return msg;
      }

      const msgTime = new Date(msg.createdAt).getTime();
      let best = candidates[0];
      let bestDiff = Math.abs(msgTime - best.createdAt);
      for (let i = 1; i < candidates.length; i++) {
        const diff = Math.abs(msgTime - candidates[i].createdAt);
        if (diff < bestDiff) {
          best = candidates[i];
          bestDiff = diff;
        }
      }

      // Only attach if it's reasonably close or the applicant only applied once
      if (candidates.length === 1 || bestDiff < 1000 * 60 * 60 * 24) {
        return {
          ...msg,
          jobApplicationId: best.filename ? best._id : undefined,
          resumeFilename: best.filename || undefined,
          resumeUrl: best.resumeUrl || undefined,
        };
      }
      return msg;
    });

    return NextResponse.json({ success: true, messages: enriched });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to load messages." }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  const session = await requireAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ error: "Message id is required." }, { status: 400 });
    }

    await connectDB();
    await ContactMessage.findByIdAndDelete(id);
    return NextResponse.json({ success: true });
  } catch (e) {
    console.error(e);
    return NextResponse.json({ error: "Failed to delete message." }, { status: 500 });
  }
}
