import { auth } from "@/auth.config";

export async function login(email: string, password: string) {
    return await auth.api.signInEmail({
        body: {
            email,
            password,
        },
        asResponse: true
    });
}