import NextAuth from "next-auth";
import Google from "next-auth/providers/google";
import GitHub from "next-auth/providers/github";
import Credentials from "next-auth/providers/credentials";
import { createAdminClient } from "@/lib/supabase/admin";
import { createClient } from "@supabase/supabase-js";
export const { handlers, signIn, signOut, auth } = NextAuth({
  secret: process.env.NEXTAUTH_SECRET,
  trustHost: true,
  session: { strategy: "jwt" },
  pages: { signIn: "/en/signin" },
  providers: [
    ...(process.env.GOOGLE_CLIENT_ID
      ? [
          Google({
            clientId: process.env.GOOGLE_CLIENT_ID,
            clientSecret: process.env.GOOGLE_CLIENT_SECRET!,
          }),
        ]
      : []),
    ...(process.env.GITHUB_CLIENT_ID
      ? [
          GitHub({
            clientId: process.env.GITHUB_CLIENT_ID,
            clientSecret: process.env.GITHUB_CLIENT_SECRET!,
          }),
        ]
      : []),
    Credentials({
      credentials: { email: {}, password: {} },
      async authorize(credentials) {
        if (
          typeof credentials.email !== "string" ||
          typeof credentials.password !== "string"
        )
          return null;
        const { data, error } = await createClient(
          process.env.NEXT_PUBLIC_SUPABASE_URL!,
          process.env.SUPABASE_PUBLISHABLE_DEFAULT_KEY ||
            process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
          { auth: { persistSession: false, autoRefreshToken: false } },
        ).auth.signInWithPassword({
          email: credentials.email,
          password: credentials.password,
        });
        if (error || !data.user?.email_confirmed_at) return null;
        return {
          id: data.user.id,
          email: data.user.email,
          name:
            data.user.user_metadata?.username || data.user.email?.split("@")[0],
        };
      },
    }),
  ],
  callbacks: {
    async signIn({ user, account, profile }) {
      if (account?.provider === "credentials") return true;
      if (!user.email) return false;
      if (account?.provider === "google" && profile?.email_verified !== true)
        return false;
      if (account?.provider === "github") {
        const response = await fetch("https://api.github.com/user/emails", {
          headers: {
            Authorization: `Bearer ${account.access_token}`,
            Accept: "application/vnd.github+json",
          },
        });
        if (!response.ok) return false;
        const emails = (await response.json()) as {
          email: string;
          verified: boolean;
          primary: boolean;
        }[];
        const verified = emails.find((e) => e.verified && e.primary);
        if (!verified) return false;
        user.email = verified.email;
      }
      const db = createAdminClient();
      for (let page = 1; ; page++) {
        const { data, error } = await db.auth.admin.listUsers({
          page,
          perPage: 1000,
        });
        if (error) return false;
        const existing = data.users.find(
          (u) => u.email?.toLowerCase() === user.email!.toLowerCase(),
        );
        if (existing) {
          if (!existing.email_confirmed_at) return false;
          user.id = existing.id;
          return true;
        }
        if (data.users.length < 1000) break;
      }
      const { data, error } = await db.auth.admin.createUser({
        email: user.email,
        email_confirm: true,
        user_metadata: { username: user.name || user.email.split("@")[0] },
      });
      if (error || !data.user) return false;
      user.id = data.user.id;
      return true;
    },
    async jwt({ token, user }) {
      if (user) token.id = user.id;
      token.role = "customer";
      if (token.id && process.env.SUPABASE_SERVICE_ROLE_KEY) {
        const { data, error } = await createAdminClient()
          .from("commerce_roles")
          .select("role")
          .eq("user_id", token.id)
          .maybeSingle();
        if (!error && data?.role === "admin") token.role = "admin";
      }
      return token;
    },
    async session({ session, token }) {
      session.user.id = token.id as string;
      session.user.role = token.role === "admin" ? "admin" : "customer";
      return session;
    },
    async redirect({ url, baseUrl }) {
      try {
        const target = new URL(url, baseUrl);
        if (target.origin === baseUrl && !target.pathname.includes("signin"))
          return target.href;
      } catch {}
      return `${baseUrl}/en/account`;
    },
  },
});
