import { createAuthClient } from "better-auth/react"
import { nextCookies } from "better-auth/next-js";

export const authClient = createAuthClient({
    baseURL: process.env.BETTER_AUTH_URL,
    plugins: [nextCookies()] // make sure this "nextCookies()" is the last plugin in the array 
})

export const { signIn, signUp, useSession } = createAuthClient()