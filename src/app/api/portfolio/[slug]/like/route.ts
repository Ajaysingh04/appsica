import crypto from "crypto";
import mongoose from "mongoose";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Project from "@/models/Project";
import PortfolioLike from "@/models/PortfolioLike";
import PortfolioLikeActivity from "@/models/PortfolioLikeActivity";
import User from "@/models/User";
import { apiError } from "@/lib/apiResponse";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { resolvePublishedProject } from "@/lib/portfolioEngagement";

const VISITOR_COOKIE = "appsica_visitor_id";

type RouteParams = { params: Promise<{ slug: string }> };

async function resolveActor() {
  const session = await getServerSession(authOptions);
  const cookieStore = await cookies();
  let visitorId = cookieStore.get(VISITOR_COOKIE)?.value?.trim() || "";
  let shouldSetCookie = false;

  if (session?.user?.id && mongoose.Types.ObjectId.isValid(session.user.id)) {
    return {
      isAuthenticated: true,
      userObjectId: new mongoose.Types.ObjectId(session.user.id),
      visitorId: undefined,
      shouldSetCookie: false,
      sessionUser: session.user,
    };
  }

  if (!visitorId) {
    visitorId = crypto.randomUUID();
    shouldSetCookie = true;
  }

  return {
    isAuthenticated: false,
    userObjectId: undefined,
    visitorId,
    shouldSetCookie,
    sessionUser: null,
  };
}

function attachVisitorCookie(
  res: NextResponse,
  visitorId: string | undefined,
  shouldSetCookie: boolean
) {
  if (shouldSetCookie && visitorId) {
    res.cookies.set(VISITOR_COOKIE, visitorId, {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
    });
  }
  return res;
}

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const actor = await resolveActor();
    const ip = getClientIp(request);
    const rateKey = actor.isAuthenticated
      ? `like:u:${String(actor.userObjectId)}:${ip}`
      : `like:v:${actor.visitorId}:${ip}`;

    const rl = checkRateLimit(rateKey, 40, 60_000);
    if (!rl.allowed) {
      return apiError(
        `Too many requests. Please wait ${rl.retryAfterSeconds}s.`,
        429
      );
    }

    const { slug } = await params;
    const project = (await resolvePublishedProject(slug)) as any;
    if (!project) {
      return apiError("Project not found.", 404);
    }

    await connectDB();
    const projectObjectId = new mongoose.Types.ObjectId(String(project._id));

    let userName = "Guest Visitor";
    let userEmail = `guest-${(actor.visitorId || "anon").slice(0, 8)}@visitor.local`;

    if (actor.isAuthenticated && actor.userObjectId) {
      const userDoc = (await User.findById(actor.userObjectId)
        .select("name email")
        .lean()) as { name?: string; email?: string } | null;

      userName = userDoc?.name || actor.sessionUser?.name || "Appsica User";
      userEmail =
        userDoc?.email || actor.sessionUser?.email || "user@appsica.com";
    }

    const likeDoc: Record<string, any> = {
      projectId: projectObjectId,
    };
    if (actor.isAuthenticated && actor.userObjectId) {
      likeDoc.userId = actor.userObjectId;
    } else {
      likeDoc.visitorId = actor.visitorId;
    }

    try {
      await PortfolioLike.create(likeDoc);
    } catch (err: any) {
      if (err?.code === 11000) {
        const res = NextResponse.json({
          success: true,
          projectId: String(projectObjectId),
          slug: project.slug,
          liked: true,
          alreadyLiked: true,
        });
        return attachVisitorCookie(res, actor.visitorId, actor.shouldSetCookie);
      }
      throw err;
    }

    const likesCount = await PortfolioLike.countDocuments({
      projectId: projectObjectId,
    });

    await Promise.all([
      Project.findByIdAndUpdate(projectObjectId, {
        $set: { likesCount },
      }),
      PortfolioLikeActivity.create({
        ...(actor.userObjectId ? { userId: actor.userObjectId } : {}),
        ...(actor.visitorId ? { visitorId: actor.visitorId } : {}),
        isAuthenticated: actor.isAuthenticated,
        projectId: projectObjectId,
        userName,
        userEmail,
        projectTitle: project.title,
        projectSlug: project.slug,
        action: "liked",
      }),
    ]);

    const res = NextResponse.json({
      success: true,
      projectId: String(projectObjectId),
      slug: project.slug,
      liked: true,
    });
    return attachVisitorCookie(res, actor.visitorId, actor.shouldSetCookie);
  } catch (error: any) {
    return apiError(error?.message || "Failed to like project.", 500);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const actor = await resolveActor();
    const ip = getClientIp(request);
    const rateKey = actor.isAuthenticated
      ? `unlike:u:${String(actor.userObjectId)}:${ip}`
      : `unlike:v:${actor.visitorId}:${ip}`;

    const rl = checkRateLimit(rateKey, 40, 60_000);
    if (!rl.allowed) {
      return apiError(
        `Too many requests. Please wait ${rl.retryAfterSeconds}s.`,
        429
      );
    }

    const { slug } = await params;
    const project = (await resolvePublishedProject(slug)) as any;
    if (!project) {
      return apiError("Project not found.", 404);
    }

    await connectDB();
    const projectObjectId = new mongoose.Types.ObjectId(String(project._id));

    const deleteQuery: Record<string, any> = {
      projectId: projectObjectId,
    };
    if (actor.isAuthenticated && actor.userObjectId) {
      deleteQuery.userId = actor.userObjectId;
    } else {
      deleteQuery.visitorId = actor.visitorId;
    }

    const deleted = await PortfolioLike.findOneAndDelete(deleteQuery);

    if (deleted) {
      const likesCount = await PortfolioLike.countDocuments({
        projectId: projectObjectId,
      });

      let userName = "Guest Visitor";
      let userEmail = `guest-${(actor.visitorId || "anon").slice(0, 8)}@visitor.local`;
      if (actor.isAuthenticated && actor.userObjectId) {
        const userDoc = (await User.findById(actor.userObjectId)
          .select("name email")
          .lean()) as { name?: string; email?: string } | null;
        userName = userDoc?.name || actor.sessionUser?.name || "Appsica User";
        userEmail =
          userDoc?.email || actor.sessionUser?.email || "user@appsica.com";
      }

      await Promise.all([
        Project.findByIdAndUpdate(projectObjectId, {
          $set: { likesCount },
        }),
        PortfolioLikeActivity.create({
          ...(actor.userObjectId ? { userId: actor.userObjectId } : {}),
          ...(actor.visitorId ? { visitorId: actor.visitorId } : {}),
          isAuthenticated: actor.isAuthenticated,
          projectId: projectObjectId,
          userName,
          userEmail,
          projectTitle: project.title,
          projectSlug: project.slug,
          action: "unliked",
        }),
      ]);
    }

    const res = NextResponse.json({
      success: true,
      projectId: String(projectObjectId),
      slug: project.slug,
      liked: false,
    });
    return attachVisitorCookie(res, actor.visitorId, actor.shouldSetCookie);
  } catch (error: any) {
    return apiError(error?.message || "Failed to unlike project.", 500);
  }
}
