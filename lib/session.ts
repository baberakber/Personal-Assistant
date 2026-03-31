import { getServerSession } from "next-auth";
import { authOptions } from "@/lib/auth";

export async function getSession() {
  return getServerSession(authOptions);
}

export async function requireAuth() {
  const session = await getSession();
  if (!session?.user?.id) {
    // API routes: make unauthorized requests return 401.
    // Next's default error handler will often use a `status` field on thrown errors.
    const err = new Error("Unauthorized");
    (err as any).status = 401;
    throw err;
  }
  return session;
}
