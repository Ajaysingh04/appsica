import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import Project from "@/models/Project";
import PortfolioLike from "@/models/PortfolioLike";
import PortfolioLikeActivity from "@/models/PortfolioLikeActivity";
import { apiError, apiSuccess } from "@/lib/apiResponse";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return apiError("Unauthorized. Please sign in as admin.", 401);
    }
    if (session.user.role !== "admin") {
      return apiError("Forbidden. Admin access required.", 403);
    }

    await connectDB();

    const now = new Date();
    const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);
    const fourteenDaysAgo = new Date(
      now.getFullYear(),
      now.getMonth(),
      now.getDate() - 13
    );
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const [
      projects,
      totalPortfolioLikes,
      allLikesActors,
      likesPerProjectAgg,
      recentLikesPerProjectAgg,
      likesToday,
      likesThisMonth,
      dailyActivities,
      monthlyActivities,
    ] = await Promise.all([
      Project.find({ published: { $ne: false }, isDemo: { $ne: true } })
        .select("_id title slug category order")
        .sort({ order: 1, createdAt: -1 })
        .lean(),
      PortfolioLike.countDocuments({}),
      PortfolioLike.find({}).select("userId visitorId").lean(),
      PortfolioLike.aggregate([
        {
          $group: {
            _id: "$projectId",
            totalLikes: { $sum: 1 },
            uniqueActors: {
              $addToSet: {
                $ifNull: [{ $toString: "$userId" }, "$visitorId"],
              },
            },
          },
        },
      ]),
      PortfolioLike.aggregate([
        { $match: { createdAt: { $gte: sevenDaysAgo } } },
        { $group: { _id: "$projectId", recentLikes: { $sum: 1 } } },
      ]),
      PortfolioLikeActivity.countDocuments({
        action: "liked",
        createdAt: { $gte: startOfToday },
      }),
      PortfolioLikeActivity.countDocuments({
        action: "liked",
        createdAt: { $gte: startOfMonth },
      }),
      PortfolioLikeActivity.find({
        createdAt: { $gte: fourteenDaysAgo },
      })
        .select("action createdAt")
        .lean(),
      PortfolioLikeActivity.find({
        createdAt: { $gte: sixMonthsAgo },
      })
        .select("action createdAt")
        .lean(),
    ]);

    const uniqueActorsSet = new Set<string>();
    for (const row of allLikesActors as any[]) {
      if (row.userId) uniqueActorsSet.add(`u:${String(row.userId)}`);
      else if (row.visitorId) uniqueActorsSet.add(`v:${String(row.visitorId)}`);
    }

    const projectStatsMap = new Map<
      string,
      { totalLikes: number; uniqueUsers: number }
    >();
    for (const row of likesPerProjectAgg) {
      projectStatsMap.set(String(row._id), {
        totalLikes: row.totalLikes || 0,
        uniqueUsers: Array.isArray(row.uniqueActors)
          ? row.uniqueActors.filter(Boolean).length
          : 0,
      });
    }

    const recentStatsMap = new Map<string, number>();
    for (const row of recentLikesPerProjectAgg) {
      recentStatsMap.set(String(row._id), row.recentLikes || 0);
    }

    const projectAnalyticsRaw = projects.map((p: any) => {
      const pid = String(p._id);
      const stats = projectStatsMap.get(pid) || { totalLikes: 0, uniqueUsers: 0 };
      const recentLikes7d = recentStatsMap.get(pid) || 0;
      return {
        projectId: pid,
        title: p.title,
        slug: p.slug,
        category: p.category || "web",
        totalLikes: stats.totalLikes,
        uniqueUsers: stats.uniqueUsers,
        recentLikes7d,
      };
    });

    projectAnalyticsRaw.sort((a, b) => {
      if (b.totalLikes !== a.totalLikes) return b.totalLikes - a.totalLikes;
      return b.recentLikes7d - a.recentLikes7d;
    });

    const maxLikes = projectAnalyticsRaw[0]?.totalLikes || 0;

    const projectAnalytics = projectAnalyticsRaw.map((item, idx) => {
      let popularityLevel: "High" | "Medium" | "Low" = "Low";
      if (item.totalLikes > 0) {
        if (maxLikes <= 2) {
          popularityLevel = item.totalLikes === maxLikes ? "High" : "Medium";
        } else if (item.totalLikes >= Math.ceil(maxLikes * 0.6)) {
          popularityLevel = "High";
        } else if (item.totalLikes >= Math.ceil(maxLikes * 0.25)) {
          popularityLevel = "Medium";
        }
      }

      return {
        ...item,
        rank: idx + 1,
        popularityLevel,
        isMostLiked: maxLikes > 0 && idx === 0 && item.totalLikes === maxLikes,
        isTrending: item.totalLikes > 0 && (item.recentLikes7d > 0 || idx < 3),
      };
    });

    const totalProjectsLiked = projectAnalytics.filter(
      (p) => p.totalLikes > 0
    ).length;

    const mostPopularProject =
      projectAnalytics[0] && projectAnalytics[0].totalLikes > 0
        ? {
            title: projectAnalytics[0].title,
            slug: projectAnalytics[0].slug,
            likesCount: projectAnalytics[0].totalLikes,
          }
        : null;

    // Daily likes (last 14 days)
    const dailyMap = new Map<string, { label: string; likes: number; unlikes: number }>();
    for (let i = 13; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth(), now.getDate() - i);
      const key = d.toISOString().slice(0, 10);
      const label = d.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
      dailyMap.set(key, { label, likes: 0, unlikes: 0 });
    }
    for (const act of dailyActivities as any[]) {
      const key = new Date(act.createdAt).toISOString().slice(0, 10);
      const entry = dailyMap.get(key);
      if (entry) {
        if (act.action === "liked") entry.likes += 1;
        else entry.unlikes += 1;
      }
    }
    const dailyLikes = Array.from(dailyMap.entries()).map(([date, v]) => ({
      date,
      ...v,
    }));

    // Weekly engagement (last 8 weeks)
    const weeklyEngagement: { label: string; likes: number; unlikes: number }[] = [];
    for (let w = 7; w >= 0; w--) {
      const end = new Date(now.getFullYear(), now.getMonth(), now.getDate() - w * 7, 23, 59, 59, 999);
      const start = new Date(end.getTime() - 6 * 24 * 60 * 60 * 1000);
      start.setHours(0, 0, 0, 0);
      let likes = 0;
      let unlikes = 0;
      for (const act of monthlyActivities as any[]) {
        const t = new Date(act.createdAt).getTime();
        if (t >= start.getTime() && t <= end.getTime()) {
          if (act.action === "liked") likes += 1;
          else unlikes += 1;
        }
      }
      weeklyEngagement.push({
        label: start.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
        likes,
        unlikes,
      });
    }

    // Monthly engagement (last 6 months)
    const monthlyMap = new Map<string, { label: string; likes: number; unlikes: number }>();
    for (let m = 5; m >= 0; m--) {
      const d = new Date(now.getFullYear(), now.getMonth() - m, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const label = d.toLocaleDateString("en-US", { month: "short", year: "2-digit" });
      monthlyMap.set(key, { label, likes: 0, unlikes: 0 });
    }
    for (const act of monthlyActivities as any[]) {
      const d = new Date(act.createdAt);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
      const entry = monthlyMap.get(key);
      if (entry) {
        if (act.action === "liked") entry.likes += 1;
        else entry.unlikes += 1;
      }
    }
    const monthlyEngagement = Array.from(monthlyMap.values());

    // Project comparison (top 8)
    const projectComparison = projectAnalytics.slice(0, 8).map((p) => ({
      projectId: p.projectId,
      label: p.title,
      likes: p.totalLikes,
      uniqueUsers: p.uniqueUsers,
    }));

    return apiSuccess({
      overview: {
        totalPortfolioLikes,
        totalProjectsLiked,
        totalUniqueUsers: uniqueActorsSet.size,
        mostPopularProject,
        likesToday,
        likesThisMonth,
      },
      projectAnalytics,
      charts: {
        projectComparison,
        dailyLikes,
        weeklyEngagement,
        monthlyEngagement,
      },
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to load project analytics.", 500);
  }
}

