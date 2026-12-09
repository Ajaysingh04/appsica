import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Project from "@/models/Project";
import PortfolioLike from "@/models/PortfolioLike";
import PortfolioLikeActivity from "@/models/PortfolioLikeActivity";
import User from "@/models/User";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { resolvePublishedProject } from "@/lib/portfolioEngagement";

type RouteParams = { params: Promise<{ slug: string }> };

export async function POST(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return apiError("Authentication required to like projects.", 401);
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`like:${session.user.id}:${ip}`, 40, 60_000);
    if (!rl.allowed) {
      return apiError(
        `Too many requests. Please wait ${rl.retryAfterSeconds}s.`,
        429
      );
    }

    if (!mongoose.Types.ObjectId.isValid(session.user.id)) {
      return apiError("Invalid user session.", 400);
    }

    const { slug } = await params;
    const project = (await resolvePublishedProject(slug)) as any;
    if (!project) {
      return apiError("Project not found.", 404);
    }

    await connectDB();
    const userObjectId = new mongoose.Types.ObjectId(session.user.id);
    const projectObjectId = new mongoose.Types.ObjectId(String(project._id));

    // Fetch authoritative user details for activity log
    const userDoc = (await User.findById(userObjectId)
      .select("name email")
      .lean()) as { name?: string; email?: string } | null;

    const userName = userDoc?.name || session.user.name || "Appsica User";
    const userEmail =
      userDoc?.email || session.user.email || "user@appsica.com";

    try {
      await PortfolioLike.create({
        userId: userObjectId,
        projectId: projectObjectId,
      });
    } catch (err: any) {
      if (err?.code === 11000) {
        const currentCount = await PortfolioLike.countDocuments({
          projectId: projectObjectId,
        });
        return apiSuccess({
          projectId: String(projectObjectId),
          slug: project.slug,
          liked: true,
          likesCount: currentCount,
          alreadyLiked: true,
        });
      }
      throw err;
    }

    // Recompute authoritative count and sync Project.likesCount atomically
    const likesCount = await PortfolioLike.countDocuments({
      projectId: projectObjectId,
    });

    await Promise.all([
      Project.findByIdAndUpdate(projectObjectId, {
        $set: { likesCount },
      }),
      PortfolioLikeActivity.create({
        userId: userObjectId,
        projectId: projectObjectId,
        userName,
        userEmail,
        projectTitle: project.title,
        projectSlug: project.slug,
        action: "liked",
      }),
    ]);

    return apiSuccess({
      projectId: String(projectObjectId),
      slug: project.slug,
      liked: true,
      likesCount,
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to like project.", 500);
  }
}

export async function DELETE(request: Request, { params }: RouteParams) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user?.id) {
      return apiError("Authentication required to unlike projects.", 401);
    }

    const ip = getClientIp(request);
    const rl = checkRateLimit(`unlike:${session.user.id}:${ip}`, 40, 60_000);
    if (!rl.allowed) {
      return apiError(
        `Too many requests. Please wait ${rl.retryAfterSeconds}s.`,
        429
      );
    }

    if (!mongoose.Types.ObjectId.isValid(session.user.id)) {
      return apiError("Invalid user session.", 400);
    }

    const { slug } = await params;
    const project = (await resolvePublishedProject(slug)) as any;
    if (!project) {
      return apiError("Project not found.", 404);
    }

    await connectDB();
    const userObjectId = new mongoose.Types.ObjectId(session.user.id);
    const projectObjectId = new mongoose.Types.ObjectId(String(project._id));

    const deleted = await PortfolioLike.findOneAndDelete({
      userId: userObjectId,
      projectId: projectObjectId,
    });

    const likesCount = await PortfolioLike.countDocuments({
      projectId: projectObjectId,
    });

    if (deleted) {
      const userDoc = (await User.findById(userObjectId)
        .select("name email")
        .lean()) as { name?: string; email?: string } | null;

      await Promise.all([
        Project.findByIdAndUpdate(projectObjectId, {
          $set: { likesCount },
        }),
        PortfolioLikeActivity.create({
          userId: userObjectId,
          projectId: projectObjectId,
          userName: userDoc?.name || session.user.name || "Appsica User",
          userEmail:
            userDoc?.email || session.user.email || "user@appsica.com",
          projectTitle: project.title,
          projectSlug: project.slug,
          action: "unliked",
        }),
      ]);
    }

    return apiSuccess({
      projectId: String(projectObjectId),
      slug: project.slug,
      liked: false,
      likesCount,
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to unlike project.", 500);
  }
}

