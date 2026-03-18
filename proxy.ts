import { NextRequest, NextResponse } from "next/server";
import { headers } from "next/headers";
import { auth } from "@/auth.config";
import {REDIRECT_URLS} from '@/shared/constants/auth.constants';

export async function proxy(request: NextRequest) {
    const session = await auth.api.getSession({
        headers: await headers()
    })

    // THIS IS NOT SECURE!
    // This is the recommended approach to optimistically redirect users
    // We recommend handling auth checks in each page/route
    if (!session) {
        return NextResponse.redirect(new URL(REDIRECT_URLS.signIn, request.url));
    }

    return NextResponse.next();
}

export const config = {
    matcher: ["/"], // Specify the routes the middleware applies to
};