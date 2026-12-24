import mongoose from "mongoose";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import PortfolioLike from "@/models/PortfolioLike";
import PortfolioLikeActivity from "@/models/PortfolioLikeActivity";
import ThankYouLog from "@/models/ThankYouLog";
import { apiError, apiSuccess } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return apiError("Unauthorized. Please sign in as admin.", 401);
    }
    if (session.user.role !== "admin") {
      return apiError("Forbidden. Admin access required.", 403);
    }

    await connectDB();

    const { searchParams } = new URL(request.url);
    const page = Math.max(1, parseInt(searchParams.get("page") || "1", 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(searchParams.get("limit") || "15", 10) || 15)
    );
    const search = (searchParams.get("search") || "").trim();
    const projectId = (searchParams.get("projectId") || "").trim();
    const action = (searchParams.get("action") || "all").trim();
    const dateFrom = (searchParams.get("dateFrom") || "").trim();
    const dateTo = (searchParams.get("dateTo") || "").trim();
    const sort = (searchParams.get("sort") || "latest").trim();

    const filter: any = {};

    if (search) {
      const escaped = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      const regex = new RegExp(escaped, "i");
      filter.$or = [{ userName: regex }, { userEmail: regex }];
    }

    if (projectId && projectId !== "all" && mongoose.Types.ObjectId.isValid(projectId)) {
      filter.projectId = new mongoose.Types.ObjectId(projectId);
    }

    if (action === "liked" || action === "unliked") {
      filter.action = action;
    }

    if (dateFrom || dateTo) {
      filter.createdAt = {};
      if (dateFrom) {
        const start = new Date(dateFrom);
        if (!isNaN(start.getTime())) {
          start.setHours(0, 0, 0, 0);
          filter.createdAt.$gte = start;
        }
      }
      if (dateTo) {
        const end = new Date(dateTo);
        if (!isNaN(end.getTime())) {
          end.setHours(23, 59, 59, 999);
          filter.createdAt.$lte = end;
        }
      }
      if (Object.keys(filter.createdAt).length === 0) {
        delete filter.createdAt;
      }
    }

    let items: any[] = [];
    let totalCount = 0;

    if (sort === "active_users") {
      // Rank users by total number of active likes / activity count, then latest
      const activeUserAgg = await PortfolioLikeActivity.aggregate([
        { $match: filter },
        {
          $group: {
            _id: "$userId",
            activityCount: { $sum: 1 },
          },
        },
      ]);
      const userCountMap = new Map<string, number>();
      for (const row of activeUserAgg) {
        userCountMap.set(String(row._id), row.activityCount);
      }

      const allMatched = await PortfolioLikeActivity.find(filter)
        .sort({ createdAt: -1 })
        .lean();
      totalCount = allMatched.length;

      allMatched.sort((a: any, b: any) => {
        const countA = userCountMap.get(String(a.userId)) || 0;
        const countB = userCountMap.get(String(b.userId)) || 0;
        if (countB !== countA) return countB - countA;
        return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      });

      const startIdx = (page - 1) * limit;
      items = allMatched.slice(startIdx, startIdx + limit);
    } else {
      const [docs, count] = await Promise.all([
        PortfolioLikeActivity.find(filter)
          .sort({ createdAt: -1 })
          .skip((page - 1) * limit)
          .limit(limit)
          .lean(),
        PortfolioLikeActivity.countDocuments(filter),
      ]);
      items = docs;
      totalCount = count;
    }

    // Check current active like status for each (userId/visitorId, projectId) in page
    const pairFilters = items
      .map((item) => {
        if (item.userId) {
          return { userId: item.userId, projectId: item.projectId };
        }
        if (item.visitorId) {
          return { visitorId: item.visitorId, projectId: item.projectId };
        }
        return null;
      })
      .filter(Boolean) as any[];

    const activeLikes =
      pairFilters.length > 0
        ? await PortfolioLike.find({ $or: pairFilters })
            .select("userId visitorId projectId")
            .lean()
        : [];

    const activePairSet = new Set(
      activeLikes.map((l: any) =>
        l.userId
          ? `u:${String(l.userId)}:${String(l.projectId)}`
          : `v:${String(l.visitorId)}:${String(l.projectId)}`
      )
    );

    // Always include latest 10 unfiltered activities for live feed & real-time toast detection
    const latestDocs = await PortfolioLikeActivity.find({})
      .sort({ createdAt: -1 })
      .limit(10)
      .lean();

    const allEmails = Array.from(
      new Set(
        [...items, ...latestDocs]
          .map((d: any) => d.userEmail)
          .filter((e: any) => typeof e === "string" && !e.endsWith("@visitor.local"))
      )
    );

    const thankLogs =
      allEmails.length > 0
        ? await ThankYouLog.find({ recipientEmail: { $in: allEmails } })
            .sort({ createdAt: -1 })
            .select("recipientEmail projectTitle createdAt")
            .lean()
        : [];

    const thankedMap = new Map<string, string>();
    for (const log of thankLogs as any[]) {
      const k = `${log.recipientEmail}:${log.projectTitle}`;
      if (!thankedMap.has(k)) {
        thankedMap.set(k, log.createdAt);
      }
    }

    const activities = items.map((item: any) => {
      const pairKey = item.userId
        ? `u:${String(item.userId)}:${String(item.projectId)}`
        : `v:${String(item.visitorId)}:${String(item.projectId)}`;

      return {
        _id: String(item._id),
        userId: item.userId ? String(item.userId) : null,
        visitorId: item.visitorId || null,
        isAuthenticated: Boolean(item.isAuthenticated ?? item.userId),
        projectId: String(item.projectId),
        userName: item.userName,
        userEmail: item.userEmail,
        projectTitle: item.projectTitle,
        projectSlug: item.projectSlug,
        action: item.action,
        currentlyLiked: activePairSet.has(pairKey),
        thankedAt: thankedMap.get(`${item.userEmail}:${item.projectTitle}`) || null,
        createdAt: item.createdAt,
      };
    });

    const latestFeed = latestDocs.map((item: any) => ({
      _id: String(item._id),
      userId: item.userId ? String(item.userId) : null,
      visitorId: item.visitorId || null,
      isAuthenticated: Boolean(item.isAuthenticated ?? item.userId),
      projectId: String(item.projectId),
      userName: item.userName,
      userEmail: item.userEmail,
      projectTitle: item.projectTitle,
      projectSlug: item.projectSlug,
      action: item.action,
      thankedAt: thankedMap.get(`${item.userEmail}:${item.projectTitle}`) || null,
      createdAt: item.createdAt,
    }));

    return apiSuccess({
      activities,
      latestFeed,
      pagination: {
        page,
        limit,
        totalCount,
        totalPages: Math.max(1, Math.ceil(totalCount / limit)),
      },
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to load portfolio activities.", 500);
  }
}

