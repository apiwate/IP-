test("GET resources คืนรายการว่าง", async () => {
  const response = await app.handle(
    new Request("http://localhost/api/v1/resources")
  );
  expect(response.status).toBe(200);
  expect(await response.json()).toEqual({ data: [] });
});

import { expect, test } from "bun:test";
import { eq } from "drizzle-orm";
import { db } from "../src/db/client";
import { resources } from "../src/db/schema";
import app from "../src";

test("rollback เมื่อเพิ่ม code ซ้ำ", () => {
  const code = "A01";
  const before = db.select().from(resources)
    .where(eq(resources.code, code)).all();
  expect(before).toEqual([]);

  let firstInserted = false;
  expect(() => db.transaction((tx) => {
    tx.insert(resources).values({ code, name: "Item A" }).run();
    firstInserted = true;
    tx.insert(resources).values({ code, name: "Item B" }).run();
  })).toThrow();

  expect(firstInserted).toBe(true);
  const after = db.select().from(resources)
    .where(eq(resources.code, code)).all();
  expect(after).toEqual([]);
});

//รันกับฐานข้อมูลทดสอบที่ migrate แล้วและมี UNIQUE constraint บน code หาก schema ต้องการ field เพิ่ม ให้เพิ่มค่าที่ถูกต้องทั้งสองแถว ตรวจว่าแถวแรกล้มเฉพาะเพราะแถวที่สองซ้ำ โดยตรวจ error ที่มีรหัส constraint ซึ่ง driver รองรับเพิ่มเติม ตัวอย่างนี้ยังไม่ได้ตรวจรันกับ scaffold จริง
