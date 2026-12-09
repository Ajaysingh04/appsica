import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import { checkRateLimit, getClientIp } from "@/lib/rateLimit";
import { validateEmail } from "@/utils/validateEmail";

export async function POST(request: Request) {
  try {
    const ip = getClientIp(request);
    const rl = checkRateLimit(`register:${ip}`, 15, 60_000);
    if (!rl.allowed) {
      return apiError(
        `Too many registration attempts. Please try again in ${rl.retryAfterSeconds}s.`,
        429
      );
    }

    const body = await request.json();
    const name = typeof body?.name === "string" ? body.name.trim() : "";
    const email = typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const password = typeof body?.password === "string" ? body.password : "";

    if (!name || name.length < 2 || name.length > 80) {
      return apiError("Please enter a valid name (2-80 characters).", 400);
    }

    if (!email || !validateEmail(email)) {
      return apiError("Please enter a valid email address.", 400);
    }

    if (!password || password.length < 6) {
      return apiError("Password must be at least 6 characters long.", 400);
    }

    await connectDB();

    const existing = await User.findOne({ email }).lean();
    if (existing) {
      return apiError("An account with this email already exists. Please sign in.", 409);
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const created = await User.create({
      name,
      email,
      passwordHash,
      role: "user",
    });

    return apiSuccess(
      {
        user: {
          id: created._id.toString(),
          name: created.name,
          email: created.email,
          role: created.role,
        },
      },
      { status: 201 }
    );
  } catch (error: any) {
    if (error?.code === 11000) {
      return apiError("An account with this email already exists.", 409);
    }
    return apiError(error?.message || "Failed to register account.", 500);
  }
}

