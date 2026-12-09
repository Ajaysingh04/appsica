import mongoose from "mongoose";
import connectDB from "@/lib/mongodb";
import Project from "@/models/Project";
import PortfolioLike from "@/models/PortfolioLike";

export interface ProjectEngagementSummary {
  projectId: string;
  slug: string;
  title: string;
  rating: number;
  rank: number;
  isMostLiked: boolean;
  isTrending: boolean;
  likedByMe: boolean;
}

export async function resolvePublishedProject(idOrSlug: string) {
  await connectDB();
  const clean = decodeURIComponent(idOrSlug || "").trim();
  if (!clean) return null;

  const baseFilter = { published: { $ne: false }, isDemo: { $ne: true } };

  if (mongoose.Types.ObjectId.isValid(clean)) {
    const byId = await Project.findOne({ _id: clean, ...baseFilter }).lean();
    if (byId) return byId;
  }

  return Project.findOne({ slug: clean.toLowerCase(), ...baseFilter }).lean();
}

export async function getPublicPortfolioEngagement(identity?: {
  userId?: string;
  visitorId?: string;
}) {
  await connectDB();

  const projects = await Project.find({
    published: { $ne: false },
    isDemo: { $ne: true },
  })
    .select("_id title slug likesCount order")
    .lean();

  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const userLikeOr: any[] = [];
  if (identity?.userId && mongoose.Types.ObjectId.isValid(identity.userId)) {
    userLikeOr.push({ userId: new mongoose.Types.ObjectId(identity.userId) });
  }
  if (identity?.visitorId) {
    userLikeOr.push({ visitorId: identity.visitorId });
  }

  const [totalAgg, recentAgg, userLikes] = await Promise.all([
    PortfolioLike.aggregate([
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ]),
    PortfolioLike.aggregate([
      { $match: { createdAt: { $gte: sevenDaysAgo } } },
      { $group: { _id: "$projectId", count: { $sum: 1 } } },
    ]),
    userLikeOr.length > 0
      ? PortfolioLike.find({ $or: userLikeOr }).select("projectId").lean()
      : Promise.resolve([]),
  ]);

  const countMap = new Map<string, number>();
  for (const row of totalAgg) {
    countMap.set(String(row._id), Number(row.count) || 0);
  }

  const recentMap = new Map<string, number>();
  for (const row of recentAgg) {
    recentMap.set(String(row._id), Number(row.count) || 0);
  }

  const likedSet = new Set<string>(
    (userLikes as Array<{ projectId: unknown }>).map((l) => String(l.projectId))
  );

  // Build initial list with authoritative counts from PortfolioLike
  const items = projects.map((p: any) => {
    const pid = String(p._id);
    const likesCount = countMap.has(pid)
      ? countMap.get(pid)!
      : Math.max(0, Number(p.likesCount) || 0);
    const recentLikes7d = recentMap.get(pid) || 0;
    const popularityScore = likesCount * 10 + recentLikes7d * 5;

    return {
      projectId: pid,
      slug: p.slug,
      title: p.title,
      likesCount,
      recentLikes7d,
      popularityScore,
      likedByMe: likedSet.has(pid),
    };
  });

  // Sort by likesCount desc, then recentLikes7d desc, to assign rank
  const sorted = [...items].sort((a, b) => {
    if (b.likesCount !== a.likesCount) return b.likesCount - a.likesCount;
    return b.recentLikes7d - a.recentLikes7d;
  });

  const rankMap = new Map<string, number>();
  sorted.forEach((item, index) => {
    rankMap.set(item.projectId, index + 1);
  });

  const topLikes = sorted[0]?.likesCount || 0;

  const summaries: ProjectEngagementSummary[] = items.map((item) => {
    const rank = rankMap.get(item.projectId) || 999;
    const isMostLiked = topLikes > 0 && rank === 1 && item.likesCount === topLikes;
    const isTrending =
      item.likesCount > 0 && (item.recentLikes7d >= 1 || rank <= 3);
    // Dynamic rating (4.0 base, increases smoothly with real likes up to 5.0)
    const scaleDenom = Math.max(5, topLikes);
    const rating =
      item.likesCount <= 0
        ? 4.0
        : Number(
            Math.min(5.0, 4.0 + (item.likesCount / scaleDenom) * 1.0).toFixed(1)
          );

    return {
      projectId: item.projectId,
      slug: item.slug,
      title: item.title,
      rating,
      rank,
      isMostLiked,
      isTrending,
      likedByMe: item.likedByMe,
    };
  });

  return summaries;
}

