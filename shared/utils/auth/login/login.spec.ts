import { ROLES } from "@/shared/constants/auth.constants";
import { CREDENTIALS } from "@/shared/constants/test-credentials";
import { describe, expect, it } from "vitest";
import { login } from ".";

describe("Login Test Cases", () => {
    it("admin logs in and has role=admin", async () => {
        const res = await login(CREDENTIALS.admin.email, CREDENTIALS.admin.password);
        if (!res.ok) throw new Error("Login failed");
        const { user } = await res.json();
        expect(user.role).toBe(ROLES.admin);
    });

    it("manager logs in and has role=manager", async () => {
        const res = await login(CREDENTIALS.mgrSf.email, CREDENTIALS.mgrSf.password);
        if (!res.ok) throw new Error("Login failed");
        const { user } = await res.json();
        expect(user.role).toBe(ROLES.manager);
    });

    it("staff logs in and has role=staff", async () => {
        const res = await login(CREDENTIALS.alex.email, CREDENTIALS.alex.password);
        if (!res.ok) throw new Error("Login failed");
        const { user } = await res.json();
        expect(user.role).toBe("staff");
    });

    it("user logs in and is not signed up", async () => {
        const res = await login(CREDENTIALS.notSignedUp.email, CREDENTIALS.notSignedUp.password);
        expect(res.ok).toBe(false);
        expect(res.status).toBe(401);
    });
});
