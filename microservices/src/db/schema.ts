import { sql } from "drizzle-orm";
import {
  check,
  integer,
  sqliteTable,
  text,
  uniqueIndex,
} from "drizzle-orm/sqlite-core";

export const products = sqliteTable("products", {
  id: text("id").primaryKey(),
  sku: text("sku").notNull().unique(),
  name: text("name").notNull(),
  priceCents: integer("price_cents").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const orders = sqliteTable(
  "orders",
  {
    id: text("id").primaryKey(),
    ownerId: text("owner_id").notNull(),
    status: text("status", {
      enum: ["pending", "confirmed", "cancelled"],
    }).notNull(),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [
    check(
      "orders_status_check",
      sql`${table.status} IN ('pending', 'confirmed', 'cancelled')`,
    ),
  ],
);

export const orderItems = sqliteTable(
  "order_items",
  {
    id: text("id").primaryKey(),
    orderId: text("order_id")
      .notNull()
      .references(() => orders.id, { onDelete: "cascade" }),
    productId: text("product_id").notNull(),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    unitPriceCents: integer("unit_price_cents").notNull(),
    quantity: integer("quantity").notNull(),
  },
  (table) => [
    uniqueIndex("order_items_order_id_unique").on(table.orderId),
    check(
      "order_items_quantity_check",
      sql`typeof(${table.quantity}) = 'integer' AND ${table.quantity} BETWEEN 1 AND 5`,
    ),
    check(
      "order_items_price_check",
      sql`${table.unitPriceCents} >= 0`,
    ),
  ],
);
