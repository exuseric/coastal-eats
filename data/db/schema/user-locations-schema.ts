import { pgTable, text, primaryKey } from "drizzle-orm/pg-core";
import { relations } from "drizzle-orm";
import { user } from "./auth-schema";

export const userLocations = pgTable(
  "user_locations",
  {
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    locationId: text("location_id").notNull(), // e.g. LOC-01, LOC-02
  },
  (t) => [primaryKey({ columns: [t.userId, t.locationId] })],
);

export const userLocationsRelations = relations(userLocations, ({ one }) => ({
  user: one(user, {
    fields: [userLocations.userId],
    references: [user.id],
  }),
}));
