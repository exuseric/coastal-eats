import "dotenv/config";
import { auth } from "@/auth.config";
import { db } from "@/data/db";
import { user, userLocations } from "@/data/db/schema";
import { eq } from "drizzle-orm";

type Role = "admin" | "manager" | "staff";

interface SeedUser {
    email: string;
    password: string;
    name: string;
    role: Role;
    locations?: string[];
}

const seedUsers: SeedUser[] = [
    {
        email: "admin@coastaleats.com",
        password: "admin123",
        name: "Admin",
        role: "admin",
    },
    {
        email: "mgr.sf@coastaleats.com",
        password: "manager123",
        name: "Manager SF",
        role: "manager",
        locations: ["LOC-01", "LOC-02"],
    },
    {
        email: "mgr.ny@coastaleats.com",
        password: "manager123",
        name: "Manager NY",
        role: "manager",
        locations: ["LOC-03", "LOC-04"],
    },
    {
        email: "staff.alex@coastaleats.com",
        password: "staff123",
        name: "Alex",
        role: "staff",
    },
    {
        email: "staff.jordan@coastaleats.com",
        password: "staff123",
        name: "Jordan",
        role: "staff",
    },
    {
        email: "staff.sam@coastaleats.com",
        password: "staff123",
        name: "Sam",
        role: "staff",
    },
];

async function seed() {
    console.log("🌱 Seeding database...\n");

    for (const u of seedUsers) {
        console.log(`  → Creating ${u.email} (${u.role})`);

        // Create user via Better Auth so the password is hashed
        // and stored correctly in the account table.
        const result = await auth.api.signUpEmail({
            body: {
                email: u.email,
                password: u.password,
                name: u.name,
            },
        });

        if (!result?.user?.id) {
            console.warn(`    ⚠ Skipped (may already exist): ${u.email}`);
            continue;
        }

        const userId = result.user.id;

        // Patch the role — Better Auth sets it to "staff" by default
        // since input: false prevents it being set during sign-up.
        if (u.role !== "staff") {
            await db
                .update(user)
                .set({ role: u.role })
                .where(eq(user.id, userId));
        }

        // Insert location assignments for managers.
        if (u.locations?.length) {
            await db.insert(userLocations).values(
                u.locations.map((locationId) => ({ userId, locationId })),
            );
            console.log(`    ✓ Assigned locations: ${u.locations.join(", ")}`);
        }

        console.log(`    ✓ Done`);
    }

    console.log("\n✅ Seed complete.");
    process.exit(0);
}

seed().catch((err) => {
    console.error("❌ Seed failed:", err);
    process.exit(1);
});
