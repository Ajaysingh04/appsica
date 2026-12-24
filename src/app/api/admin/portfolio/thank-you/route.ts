import mongoose from "mongoose";
import nodemailer from "nodemailer";
import { Resend } from "resend";
import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/authOptions";
import connectDB from "@/lib/mongodb";
import ThankYouLog from "@/models/ThankYouLog";
import { apiError, apiSuccess } from "@/lib/apiResponse";
import {
  buildThankYouEmailHtml,
  getDefaultThankYouMessage,
} from "@/lib/thankYouEmailTemplate";
import { validateEmail } from "@/utils/validateEmail";

export async function POST(request: Request) {
  try {
    const session = await getServerSession(authOptions);
    if (!session?.user) {
      return apiError("Unauthorized. Please sign in as admin.", 401);
    }
    if (session.user.role !== "admin") {
      return apiError("Forbidden. Only admins can send thank-you emails.", 403);
    }

    const body = await request.json();
    const recipientEmail =
      typeof body?.email === "string" ? body.email.trim().toLowerCase() : "";
    const recipientName =
      typeof body?.name === "string" ? body.name.trim() : "Valued Visitor";
    const projectTitle =
      typeof body?.projectTitle === "string"
        ? body.projectTitle.trim()
        : "our portfolio project";
    const projectId =
      typeof body?.projectId === "string" &&
      mongoose.Types.ObjectId.isValid(body.projectId)
        ? new mongoose.Types.ObjectId(body.projectId)
        : undefined;
    const subject =
      typeof body?.subject === "string" && body.subject.trim()
        ? body.subject.trim()
        : `Thank You from Appsica for liking ${projectTitle}!`;
    const customMessage =
      typeof body?.customMessage === "string" && body.customMessage.trim()
        ? body.customMessage.trim()
        : getDefaultThankYouMessage(projectTitle);

    if (
      !recipientEmail ||
      !validateEmail(recipientEmail) ||
      recipientEmail.endsWith("@visitor.local")
    ) {
      return apiError("Valid user email address is required.", 400);
    }

    const html = buildThankYouEmailHtml({
      recipientName,
      projectTitle,
      customMessage,
    });

    let mailSent = false;
    let deliveryError = "";

    // 1. Primary: Gmail SMTP via Nodemailer
    const smtpHost = process.env.SMTP_HOST;
    const smtpUser = process.env.SMTP_USER;
    const smtpPass = process.env.SMTP_PASS;

    if (smtpHost && smtpUser && smtpPass) {
      try {
        const transporter = nodemailer.createTransport({
          host: smtpHost,
          port: Number(process.env.SMTP_PORT) || 465,
          secure: process.env.SMTP_SECURE !== "false",
          auth: {
            user: smtpUser,
            pass: smtpPass,
          },
        });

        await transporter.sendMail({
          from: `"Appsica Technologies" <${smtpUser}>`,
          to: recipientEmail,
          replyTo: process.env.ADMIN_NOTIFICATION_EMAIL || smtpUser,
          subject,
          html,
        });
        mailSent = true;
      } catch (err: any) {
        deliveryError = err?.message || "SMTP delivery failed";
        console.error("[ThankYou SMTP Error]:", err);
      }
    }

    // 2. Fallback: Resend
    if (!mailSent && process.env.RESEND_API_KEY) {
      try {
        const resend = new Resend(process.env.RESEND_API_KEY);
        const fromEmail =
          process.env.RESEND_FROM_EMAIL ||
          "Appsica Technologies <onboarding@resend.dev>";
        const result = await resend.emails.send({
          from: fromEmail,
          to: [recipientEmail],
          subject,
          html,
        });
        if (!result.error) {
          mailSent = true;
        } else {
          deliveryError = result.error.message;
        }
      } catch (err: any) {
        deliveryError = err?.message || "Resend delivery failed";
      }
    }

    if (!mailSent) {
      return apiError(
        deliveryError || "Email service is not configured or failed to send.",
        500
      );
    }

    await connectDB();
    const log = await ThankYouLog.create({
      recipientEmail,
      recipientName,
      ...(projectId ? { projectId } : {}),
      projectTitle,
      subject,
      customMessage,
      sentByAdmin: session.user.email || "admin",
    });

    return apiSuccess({
      message: `Thank-you email sent to ${recipientEmail}`,
      sentAt: log.createdAt,
    });
  } catch (error: any) {
    return apiError(error?.message || "Failed to send thank-you email.", 500);
  }
}

