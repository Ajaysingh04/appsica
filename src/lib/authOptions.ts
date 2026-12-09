import type { NextAuthOptions } from "next-auth";
import CredentialsProvider from "next-auth/providers/credentials";
import GoogleProvider from "next-auth/providers/google";
import GitHubProvider from "next-auth/providers/github";
import bcrypt from "bcryptjs";
import connectDB from "@/lib/mongodb";
import Admin from "@/models/Admin";
import User from "@/models/User";

const providers: NextAuthOptions["providers"] = [
  CredentialsProvider({
    id: "admin-credentials",
    name: "Admin",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const password = credentials?.password;
      if (!email || !password) return null;

      await connectDB();
      const admin = await Admin.findOne({ email });
      if (!admin) return null;

      const valid = await bcrypt.compare(password, admin.passwordHash);
      if (!valid) return null;

      return {
        id: admin._id.toString(),
        email: admin.email,
        name: admin.name || "Admin",
        role: "admin",
      };
    },
  }),
  CredentialsProvider({
    id: "user-credentials",
    name: "User",
    credentials: {
      email: { label: "Email", type: "email" },
      password: { label: "Password", type: "password" },
    },
    async authorize(credentials) {
      const email = credentials?.email?.trim().toLowerCase();
      const password = credentials?.password;
      if (!email || !password) return null;

      await connectDB();
      const user = await User.findOne({ email });
      if (!user) return null;

      const valid = await bcrypt.compare(password, user.passwordHash);
      if (!valid) return null;

      return {
        id: user._id.toString(),
        email: user.email,
        name: user.name,
        role: user.role || "user",
      };
    },
  }),
];

if (process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET) {
  providers.push(
    GoogleProvider({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    })
  );
}

if (process.env.GITHUB_ID && process.env.GITHUB_SECRET) {
  providers.push(
    GitHubProvider({
      clientId: process.env.GITHUB_ID,
      clientSecret: process.env.GITHUB_SECRET,
    })
  );
}

export const authOptions: NextAuthOptions = {
  providers,
  session: { strategy: "jwt", maxAge: 60 * 60 * 24 * 7 },
  pages: {
    signIn: "/admin/login",
  },
  callbacks: {
    async signIn({ user, account }) {
      if (account?.provider === "google" || account?.provider === "github") {
        const email = user.email?.trim().toLowerCase();
        if (!email) return false;

        await connectDB();
        let dbUser = await User.findOne({ email });
        if (!dbUser) {
          dbUser = await User.create({
            name: user.name?.trim() || email.split("@")[0],
            email,
            provider: account.provider,
            avatar: user.image || "",
            role: "user",
          });
        } else {
          // Keep name/avatar updated on OAuth login
          const updates: Record<string, string> = {};
          if (user.name && user.name.trim() && dbUser.name !== user.name.trim()) {
            updates.name = user.name.trim();
          }
          if (user.image && dbUser.avatar !== user.image) {
            updates.avatar = user.image;
          }
          if (Object.keys(updates).length > 0) {
            await User.findByIdAndUpdate(dbUser._id, { $set: updates });
          }
        }

        user.id = dbUser._id.toString();
        (user as { role?: string }).role = dbUser.role || "user";
      }
      return true;
    },
    async jwt({ token, user }) {
      if (user) {
        token.role = (user as { role?: string }).role;
        token.sub = user.id;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.sub ?? "";
        session.user.role = token.role;
      }
      return session;
    },
  },
  secret: process.env.NEXTAUTH_SECRET,
};
