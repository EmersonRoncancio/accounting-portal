import { DrizzleAdapter } from "@auth/drizzle-adapter";
import NextAuth from "next-auth";
import Google from "next-auth/providers/google";

import { getDb, hasDatabaseUrl } from "./db/client";
import { accounts, sessions, users, verificationTokens } from "./db/schema";
import {
  getApplicationPageAccess,
  LOGIN_PATH,
  SESSION_MAX_AGE_SECONDS,
  SESSION_UPDATE_AGE_SECONDS,
} from "./features/auth/route-policy";

declare module "next-auth" {
  interface Session {
    user: {
      id: string;
      name?: string | null;
      email?: string | null;
      image?: string | null;
    };
  }
}

const useDatabaseSessions = hasDatabaseUrl();

export const { handlers, auth, signIn, signOut } = NextAuth({
  adapter: useDatabaseSessions
    ? DrizzleAdapter(getDb(), {
        usersTable: users,
        accountsTable: accounts,
        sessionsTable: sessions,
        verificationTokensTable: verificationTokens,
      })
    : undefined,
  session: {
    strategy: useDatabaseSessions ? "database" : "jwt",
    maxAge: SESSION_MAX_AGE_SECONDS,
    updateAge: SESSION_UPDATE_AGE_SECONDS,
  },
  providers: [
    Google({
      clientId: process.env.AUTH_GOOGLE_ID ?? "",
      clientSecret: process.env.AUTH_GOOGLE_SECRET ?? "",
    }),
  ],
  callbacks: {
    authorized({ auth, request }) {
      const access = getApplicationPageAccess(
        request.nextUrl.pathname,
        Boolean(auth?.user?.id),
      );
      switch (access) {
        case "allow":
          return true;
        case "redirect-to-login":
          return Response.redirect(new URL(LOGIN_PATH, request.nextUrl));
        case "redirect-to-home":
          return Response.redirect(new URL("/", request.nextUrl));
      }
    },
    session({ session, token, user }) {
      const userId = user?.id ?? token?.sub;
      if (session.user && userId) {
        session.user.id = userId;
      }
      return session;
    },
  },
});
