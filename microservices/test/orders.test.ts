import { expect, test } from "bun:test";
import { Database } from "bun:sqlite";
import { drizzle } from "drizzle-orm/bun-sqlite";
import { migrate } from "drizzle-orm/bun-sqlite/migrator";
import * as schema from "../src/db/schema";
import {
  cancelOrder,
  createOrder,
  getOrder,
  OrderError,
  type OrderErrorCode,
} from "../src/orders";

function createTestDatabase() {
  const sqlite = new Database(":memory:");
  sqlite.exec("PRAGMA foreign_keys = ON");
  const db = drizzle(sqlite, { schema });
  migrate(db, { migrationsFolder: "./drizzle" });
  db.insert(schema.products)
    .values({
      id: "product-1",
      sku: "P-001",
      name: "Notebook",
      priceCents: 1200,
      createdAt: new Date("2026-01-01T00:00:00.000Z"),
    })
    .run();

  return { db, sqlite };
}

function expectOrderError(action: () => unknown, code: OrderErrorCode) {
  try {
    action();
  } catch (error) {
    expect(error).toBeInstanceOf(OrderError);
    if (error instanceof OrderError) {
      expect(error.code).toBe(code);
    }
    return;
  }

  throw new Error(`Expected OrderError with code ${code}.`);
}

test("creates one pending order with database-owned price and owner snapshots", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const userInput = {
      productId: "product-1",
      quantity: 2,
      priceCents: 1,
      productName: "Attacker's product name",
      ownerId: "attacker",
    };
    const result = createOrder(db, "buyer-01", userInput);

    expect(result).toMatchObject({
      ownerId: "buyer-01",
      status: "pending",
      item: {
        productId: "product-1",
        productNameSnapshot: "Notebook",
        unitPriceCents: 1200,
        quantity: 2,
      },
    });
    expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
      count: 1,
    });
    expect(sqlite.query("SELECT COUNT(*) AS count FROM order_items").get()).toEqual({
      count: 1,
    });
  } finally {
    sqlite.close();
  }
});

for (const quantity of [0, 6, -1, 1.5]) {
  test(`rejects invalid quantity ${quantity} without creating an order`, () => {
    const { db, sqlite } = createTestDatabase();
    try {
      expectOrderError(
        () =>
          createOrder(db, "buyer-01", {
            productId: "product-1",
            quantity,
          }),
        "invalid_input",
      );
      expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
        count: 0,
      });
    } finally {
      sqlite.close();
    }
  });
}

const malformedInputs: unknown[] = [
  null,
  "pen-01",
  {},
  { quantity: 2 },
  { productId: "", quantity: 2 },
  { productId: 1, quantity: 2 },
  { productId: "product-1" },
  { productId: "product-1", quantity: "2" },
  { productId: "product-1", quantity: Number.NaN },
];

for (const [index, input] of malformedInputs.entries()) {
  test(`rejects malformed input ${index + 1} without creating an order`, () => {
    const { db, sqlite } = createTestDatabase();
    try {
      expectOrderError(
        () => createOrder(db, "buyer-01", input),
        "invalid_input",
      );
      expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
        count: 0,
      });
    } finally {
      sqlite.close();
    }
  });
}

for (const actorId of [null, 42, ""]) {
  test(`rejects malformed actor ${String(actorId)} without creating an order`, () => {
    const { db, sqlite } = createTestDatabase();
    try {
      expectOrderError(
        () =>
          createOrder(db, actorId, {
            productId: "product-1",
            quantity: 1,
          }),
        "invalid_input",
      );
      expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
        count: 0,
      });
    } finally {
      sqlite.close();
    }
  });
}

test("accepts quantity boundaries 1 and 5", () => {
  for (const quantity of [1, 5]) {
    const { db, sqlite } = createTestDatabase();
    try {
      expect(
        createOrder(db, "buyer-01", {
          productId: "product-1",
          quantity,
        }).item.quantity,
      ).toBe(quantity);
    } finally {
      sqlite.close();
    }
  }
});

test("rejects an unknown product without leaving an order", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    expectOrderError(
      () =>
        createOrder(db, "buyer-01", {
          productId: "missing-product",
          quantity: 1,
        }),
      "product_not_found",
    );
    expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
      count: 0,
    });
  } finally {
    sqlite.close();
  }
});

test("rolls back the order when inserting its item fails", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    sqlite.exec(`
      CREATE TRIGGER reject_order_item
      BEFORE INSERT ON order_items
      BEGIN
        SELECT RAISE(ABORT, 'injected item insert failure');
      END;
    `);

    expect(() =>
      createOrder(db, "buyer-01", {
        productId: "product-1",
        quantity: 1,
      }),
    ).toThrow();
    expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
      count: 0,
    });
    expect(sqlite.query("SELECT COUNT(*) AS count FROM order_items").get()).toEqual({
      count: 0,
    });
  } finally {
    sqlite.close();
  }
});

test("keeps the original product name and price after catalog changes", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const created = createOrder(db, "buyer-01", {
      productId: "product-1",
      quantity: 1,
    });
    sqlite
      .query("UPDATE products SET name = ?, price_cents = ? WHERE id = ?")
      .run("Updated notebook", 1800, "product-1");

    expect(
      getOrder(db, "buyer-01", created.id).item,
    ).toMatchObject({
      productNameSnapshot: "Notebook",
      unitPriceCents: 1200,
    });
  } finally {
    sqlite.close();
  }
});

test("hides another owner's order from reads and cancellation", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const created = createOrder(db, "buyer-01", {
      productId: "product-1",
      quantity: 1,
    });

    expectOrderError(
      () => getOrder(db, "buyer-02", created.id),
      "order_not_found",
    );
    expectOrderError(
      () => cancelOrder(db, "buyer-02", created.id),
      "order_not_found",
    );
    expect(
      sqlite.query("SELECT status FROM orders WHERE id = ?").get(created.id),
    ).toEqual({ status: "pending" });
  } finally {
    sqlite.close();
  }
});

test("returns order_not_found for an unknown order id without changing data", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    expectOrderError(
      () => getOrder(db, "buyer-01", "missing-order"),
      "order_not_found",
    );
    expectOrderError(
      () => cancelOrder(db, "buyer-01", "missing-order"),
      "order_not_found",
    );
    expect(sqlite.query("SELECT COUNT(*) AS count FROM orders").get()).toEqual({
      count: 0,
    });
  } finally {
    sqlite.close();
  }
});

test("allows the owner to cancel a pending order and rejects a repeat", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const created = createOrder(db, "buyer-01", {
      productId: "product-1",
      quantity: 1,
    });

    expect(cancelOrder(db, "buyer-01", created.id).status).toBe("cancelled");
    expectOrderError(
      () => cancelOrder(db, "buyer-01", created.id),
      "invalid_transition",
    );
    expect(
      sqlite.query("SELECT status FROM orders WHERE id = ?").get(created.id),
    ).toEqual({ status: "cancelled" });
  } finally {
    sqlite.close();
  }
});

test("does not cancel an order that is not pending", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const created = createOrder(db, "buyer-01", {
      productId: "product-1",
      quantity: 1,
    });

    sqlite
      .query("UPDATE orders SET status = ? WHERE id = ?")
      .run("confirmed", created.id);

    expectOrderError(
      () => cancelOrder(db, "buyer-01", created.id),
      "invalid_transition",
    );
    expect(
      sqlite.query("SELECT status FROM orders WHERE id = ?").get(created.id),
    ).toEqual({ status: "confirmed" });
  } finally {
    sqlite.close();
  }
});

test("deleting an order also deletes its item", () => {
  const { db, sqlite } = createTestDatabase();
  try {
    const created = createOrder(db, "buyer-01", {
      productId: "product-1",
      quantity: 1,
    });

    sqlite.query("DELETE FROM orders WHERE id = ?").run(created.id);

    expect(sqlite.query("SELECT COUNT(*) AS count FROM order_items").get()).toEqual({
      count: 0,
    });
  } finally {
    sqlite.close();
  }
});

for (const quantity of [0, 6, 1.5]) {
  test(`database rejects quantity ${quantity}`, () => {
    const { sqlite } = createTestDatabase();
    try {
      const orderId = `db-order-${String(quantity)}`;
      sqlite
        .query(
          "INSERT INTO orders (id, owner_id, status, created_at) VALUES (?, ?, ?, ?)",
        )
        .run(orderId, "buyer-01", "pending", Date.now());

      expect(() =>
        sqlite
          .query(
            `INSERT INTO order_items
              (id, order_id, product_id, product_name_snapshot, unit_price_cents, quantity)
              VALUES (?, ?, ?, ?, ?, ?)`,
          )
          .run(
            `db-item-${String(quantity)}`,
            orderId,
            "product-1",
            "Notebook",
            1200,
            quantity,
          ),
      ).toThrow();
    } finally {
      sqlite.close();
    }
  });
}

test("database rejects an unknown order status", () => {
  const { sqlite } = createTestDatabase();
  try {
    expect(() =>
      sqlite
        .query(
          "INSERT INTO orders (id, owner_id, status, created_at) VALUES (?, ?, ?, ?)",
        )
        .run("invalid-status-order", "buyer-01", "shipped", Date.now()),
    ).toThrow();
  } finally {
    sqlite.close();
  }
});
