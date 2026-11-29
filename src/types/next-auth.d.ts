import type { DefaultSession } from "next-auth";
import type { Role } from "@/generated/prisma/client";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      role: Role;
      credentialVersion?: string;
      mustChangePassword: boolean;
      mfaVerified?: boolean;
      mfaEnrollmentRequired?: boolean;
      mfaPendingAt?: number;
    } & DefaultSession["user"];
  }

  interface User {
    id: string;
    role: Role;
    credentialVersion: string;
    mustChangePassword: boolean;
    mfaVerified: boolean;
    mfaEnrollmentRequired: boolean;
    mfaPendingAt?: number;
  }
}

declare module "next-auth/jwt" {
  interface JWT {
    id?: string;
    role?: Role;
    credentialVersion?: string;
    mustChangePassword?: boolean;
    mfaVerified?: boolean;
    mfaEnrollmentRequired?: boolean;
    mfaPendingAt?: number;
  }
}
