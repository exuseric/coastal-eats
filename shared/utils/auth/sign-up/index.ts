import { auth } from "@/auth.config";

export type SignUpProps = {name: string, email: string, password: string};

export async function signUp({name, email, password}: SignUpProps) {
    return await auth.api.signUpEmail({
        body: {
            name,
            email,
            password,
        }
    });
}