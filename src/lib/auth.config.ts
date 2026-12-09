import type { NextAuthConfig } from "next-auth";
import { CredentialsSignin } from "next-auth";
import Credentials from "next-auth/providers/credentials";
import bcrypt from "bcryptjs";
import { prisma } from "@/lib/db";
import { checkRateLimit } from "@/lib/rate-limit";
import { credentialVersion } from "@/lib/session-version";
import { portalBaseUrl } from "@/lib/portal-url";
import { verifyTotpOrConsumeRecovery } from "@/lib/two-factor";

/** Distinguishes "password is fine but the account is not usable yet" from bad credentials. */
class PendingApproval extends CredentialsSignin {
  code = "pending";
}
class InactiveAccount extends CredentialsSignin {
  code = "inactive";
}
class TwoFactorRequired extends CredentialsSignin {
  code = "two-factor-required";
}
class WrongPortal extends CredentialsSignin {
  code = "wrong-portal";
}

export const authConfig = {
  session: { strategy: "jwt", maxAge: 12 * 60 * 60 },
  trustHost: true,
  pages: {
    signIn: "/",
  },
  providers: [
    Credentials({
      name: "Email + Password",
      credentials: {
        email: { label: "Email", type: "email" },
        password: { label: "Password", type: "password" },
        twoFactorCode: { label: "Authenticator or recovery code", type: "text" },
        audience: { label: "Login portal", type: "text" },
      },
      async authorize(credentials, request) {
        const { email, password, audience } = credentials ?? {};
        if (typeof email !== "string" || !email || typeof password !== "string" || !password || (audience !== "student" && audience !== "partner")) return null;

        const key = email.toLowerCase().trim();
        const ip = request?.headers?.get("x-real-ip")?.trim() ?? request?.headers?.get("x-forwarded-for")?.split(",")[0]?.trim() ?? "unknown";
        if (!await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 10, keyPrefix: "login" }, key) ||
            !await checkRateLimit({ windowMs: 15 * 60 * 1000, maxRequests: 60, keyPrefix: "login-ip" }, ip)) {
          throw new Error("Too many login attempts. Please try again later.");
        }

        const user = await prisma.user.findUnique({ where: { email: key } });
        if (!user) return null;

        const valid = await bcrypt.compare(password, user.passwordHash);
        if (!valid) return null;
        if ((user.role === "STUDENT") !== (audience === "student")) throw new WrongPortal();

        if (user.status === "pending") throw new PendingApproval();
        if (user.status !== "active") throw new InactiveAccount();

        let mfaVerified = user.role !== "SUPER_ADMIN";
        let mfaEnrollmentRequired = false;
        let mfaPendingAt: number | undefined;
        if (user.role === "SUPER_ADMIN") {
          if (user.twoFactorEnabled) {
            if (!credentials?.twoFactorCode) throw new TwoFactorRequired();
            const code = String(credentials.twoFactorCode).trim();
            if (!await verifyTotpOrConsumeRecovery(user, code)) return null;
            mfaVerified = true;
          } else {
            mfaEnrollmentRequired = true;
            mfaPendingAt = Date.now();
          }
        }

        return {
          id: user.id,
          role: user.role,
          email: user.email,
          name: `${user.firstName} ${user.lastName}`,
          credentialVersion: credentialVersion(user.passwordHash),
          mustChangePassword: user.mustChangePassword,
          mfaVerified,
          mfaEnrollmentRequired,
          mfaPendingAt,
        };
      },
    }),
  ],
  callbacks: {
    async redirect({ url, baseUrl }) {
      const requestHostIsVercel = new URL(baseUrl).hostname.toLowerCase().endsWith(".vercel.app");
      const canonicalBase = process.env.NODE_ENV === "production" || requestHostIsVercel ? portalBaseUrl() : baseUrl;
      const allowedOrigins = new Set([
        canonicalBase,
        "https://portal.checkmyuni.com",
        "https://checkmyuni.com",
        "https://www.checkmyuni.com",
      ]);
      try {
        const target = new URL(url, canonicalBase);
        return allowedOrigins.has(target.origin) ? target.toString() : `${canonicalBase}/`;
      } catch {
        return `${canonicalBase}/`;
      }
    },
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = user.role;
        token.credentialVersion = user.credentialVersion;
        token.mustChangePassword = user.mustChangePassword;
        token.mfaVerified = user.mfaVerified;
        token.mfaEnrollmentRequired = user.mfaEnrollmentRequired;
        token.mfaPendingAt = user.mfaPendingAt;
      } else if (token.role === "SUPER_ADMIN" && token.mfaVerified === undefined && token.mfaEnrollmentRequired === undefined) {
        // Convert pre-rollout Super Admin sessions into limited enrollment sessions.
        token.mfaVerified = false;
        token.mfaEnrollmentRequired = true;
        token.mfaPendingAt = Date.now();
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        session.user.id = token.id as string;
        session.user.role = token.role as never;
        session.user.credentialVersion = token.credentialVersion as string;
        session.user.mustChangePassword = Boolean(token.mustChangePassword);
        session.user.mfaVerified = Boolean(token.mfaVerified);
        session.user.mfaEnrollmentRequired = Boolean(token.mfaEnrollmentRequired);
        session.user.mfaPendingAt = typeof token.mfaPendingAt === "number" ? token.mfaPendingAt : undefined;
      }
      return session;
    },
  },
} satisfies NextAuthConfig;
