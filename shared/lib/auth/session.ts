"use server"
import { auth } from "@/auth.config";
import { headers } from "next/headers";
import type { NextRequest } from "next/server";

/**
 * Server Component / Server Action usage.
 * Reads the session from the incoming request cookies via Next.js headers().
 */
export async function getSession() {
    return auth.api.getSession({ headers: await headers() });
}

/**
 * Middleware usage.
 * Reads the session directly from a NextRequest object.
 */
export async function getSessionFromRequest(req: NextRequest) {
    return auth.api.getSession({ headers: req.headers });
}

export type SessionUser = NonNullable<
    Awaited<ReturnType<typeof getSession>>
>["user"];