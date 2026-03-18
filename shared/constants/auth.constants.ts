export const BASE_URL = process.env.BETTER_AUTH_URL ?? "http://localhost:3000";

export const ROLES = {
    admin: "admin",
    manager: "manager",
    staff: "staff",
};

export const AUTH_URL = {
    signIn: "/sign-in",
    onSuccessfulSignIn: "/",
};

export const SIGNUP_URL_PARAM = {
    signup: "signup",
}