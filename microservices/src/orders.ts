import { randomUUID } from "node:crypto";
import { and, eq } from "drizzle-orm";
import type { BunSQLiteDatabase } from "drizzle-orm/bun-sqlite";
import * as schema from "./db/schema";
import { orderItems, orders, products } from "./db/schema";

type OrderDatabase = BunSQLiteDatabase<typeof schema>;

export type OrderErrorCode =
  | "invalid_input"
  | "product_not_found"
  | "order_not_found"
  | "invalid_transition";

export class OrderError extends Error {
  constructor(readonly code: OrderErrorCode) {
    super(code);
    this.name = "OrderError";
  }
}

export interface OrderView {
  id: string;
  ownerId: string;
  status: "pending" | "confirmed" | "cancelled";
  createdAt: Date;
  item: {
    id: string;
    productId: string;
    productNameSnapshot: string;
    unitPriceCents: number;
    quantity: number;
  };
}

function isCreateOrderInput(
  input: unknown,
): input is { productId: string; quantity: number } {
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return false;
  }

  return (
    "productId" in input &&
    typeof input.productId === "string" &&
    input.productId.length > 0 &&
    "quantity" in input &&
    typeof input.quantity === "number" &&
    Number.isInteger(input.quantity) &&
    input.quantity >= 1 &&
    input.quantity <= 5
  );
}

function toOrderView(
  order: typeof orders.$inferSelect,
  item: typeof orderItems.$inferSelect,
): OrderView {
  return {
    id: order.id,
    ownerId: order.ownerId,
    status: order.status,
    createdAt: order.createdAt,
    item: {
      id: item.id,
      productId: item.productId,
      productNameSnapshot: item.productNameSnapshot,
      unitPriceCents: item.unitPriceCents,
      quantity: item.quantity,
    },
  };
}

export function createOrder(
  db: OrderDatabase,
  actorId: unknown,
  input: unknown,
): OrderView {
  if (
    typeof actorId !== "string" ||
    actorId.length === 0 ||
    !isCreateOrderInput(input)
  ) {
    throw new OrderError("invalid_input");
  }

  return db.transaction((tx) => {
    const product = tx
      .select({
        id: products.id,
        name: products.name,
        priceCents: products.priceCents,
      })
      .from(products)
      .where(eq(products.id, input.productId))
      .get();

    if (!product) {
      throw new OrderError("product_not_found");
    }

    const createdAt = new Date();
    const order = tx
      .insert(orders)
      .values({
        id: randomUUID(),
        ownerId: actorId,
        status: "pending",
        createdAt,
      })
      .returning()
      .get();

    if (!order) {
      throw new Error("Order insert returned no row.");
    }

    const item = tx
      .insert(orderItems)
      .values({
        id: randomUUID(),
        orderId: order.id,
        productId: product.id,
        productNameSnapshot: product.name,
        unitPriceCents: product.priceCents,
        quantity: input.quantity,
      })
      .returning()
      .get();

    if (!item) {
      throw new Error("Order item insert returned no row.");
    }

    return toOrderView(order, item);
  });
}

export function getOrder(
  db: OrderDatabase,
  actorId: string,
  orderId: string,
): OrderView {
  const order = db
    .select()
    .from(orders)
    .where(and(eq(orders.id, orderId), eq(orders.ownerId, actorId)))
    .get();

  if (!order) {
    throw new OrderError("order_not_found");
  }

  const item = db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, order.id))
    .get();

  if (!item) {
    throw new Error(`Order ${order.id} is missing its item.`);
  }

  return toOrderView(order, item);
}

export function cancelOrder(
  db: OrderDatabase,
  actorId: string,
  orderId: string,
): OrderView {
  return db.transaction((tx) => {
    const order = tx
      .select()
      .from(orders)
      .where(and(eq(orders.id, orderId), eq(orders.ownerId, actorId)))
      .get();

    if (!order) {
      throw new OrderError("order_not_found");
    }

    if (order.status !== "pending") {
      throw new OrderError("invalid_transition");
    }

    const cancelledOrder = tx
      .update(orders)
      .set({ status: "cancelled" })
      .where(
        and(
          eq(orders.id, orderId),
          eq(orders.ownerId, actorId),
          eq(orders.status, "pending"),
        ),
      )
      .returning()
      .get();

    if (!cancelledOrder) {
      throw new OrderError("invalid_transition");
    }

    const item = tx
      .select()
      .from(orderItems)
      .where(eq(orderItems.orderId, orderId))
      .get();

    if (!item) {
      throw new Error(`Order ${orderId} is missing its item.`);
    }

    return toOrderView(cancelledOrder, item);
  });
}
