import { integer, sqliteTable, text } from "drizzle-orm/sqlite-core";

export const suggestions = sqliteTable("suggestions", {
  id: integer("id").primaryKey(),
  name: text("name").notNull(),
  url: text("url").notNull().unique(),
  note: text("note").notNull(),
  submittedAt: text("submitted_at").notNull(),
});
