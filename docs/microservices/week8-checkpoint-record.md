# Week 8 — Checkpoint record
- ผู้เรียน: บอส
- Branch: week8-IP
- สภาพแวดล้อม: bun 1.4.5
- คำสั่ง: ```bun test test/orders.test.ts```
- ผลจริง: 

bun test v1.4.5 (a7733435c)

test\orders.test.ts:

```
✓ creates one pending order with database-owned price and owner snapshots [12.04ms]
✓ rejects invalid quantity 0 without creating an order [3.30ms]
✓ rejects invalid quantity 6 without creating an order [2.77ms]
✓ rejects invalid quantity -1 without creating an order [2.16ms]
✓ rejects invalid quantity 1.5 without creating an order [2.13ms]
✓ rejects malformed input 1 without creating an order [2.11ms]
✓ rejects malformed input 2 without creating an order [2.10ms]
✓ rejects malformed input 3 without creating an order [2.97ms]
✓ rejects malformed input 4 without creating an order [2.22ms]
✓ rejects malformed input 5 without creating an order [2.04ms]
✓ rejects malformed input 6 without creating an order [2.63ms]
✓ rejects malformed input 7 without creating an order [2.04ms]
✓ rejects malformed input 8 without creating an order [1.71ms]
✓ rejects malformed input 9 without creating an order [1.81ms]
✓ rejects malformed actor null without creating an order [2.09ms]
✓ rejects malformed actor 42 without creating an order [1.76ms]
✓ rejects malformed actor  without creating an order [1.72ms]
✓ accepts quantity boundaries 1 and 5 [5.75ms]
✓ rejects an unknown product without leaving an order [2.25ms]
✓ rolls back the order when inserting its item fails [2.48ms]
✓ keeps the original product name and price after catalog changes [2.88ms]
✓ hides another owner's order from reads and cancellation [2.99ms]
✓ returns order_not_found for an unknown order id without changing data [2.57ms]
✓ allows the owner to cancel a pending order and rejects a repeat [3.19ms]
✓ does not cancel an order that is not pending [2.87ms]
✓ deleting an order also deletes its item [2.51ms]
✓ database rejects quantity 0 [41.71ms]
✓ database rejects quantity 6 [2.76ms]
✓ database rejects quantity 1.5 [2.96ms]
✓ database rejects an unknown order status [2.67ms]
 30 pass
 0 fail
 82 expect() calls
Ran 30 tests across 1 file. [168.00ms]
- จำนวน tests: 30 | ผ่าน: 30 | ไม่ผ่าน: 0
```
## กรณีที่ตรวจ
| กรณี | สิ่งที่ตรวจ | ผลจริง |
|---|---|---|
| สร้างออเดอร์ | สร้างสถานะ `pending` และใช้ชื่อ/ราคาจาก DB ไม่ใช่ข้อมูลปลอมจาก client | ผ่าน |
| Quantity ถูกต้อง | รับค่า 1 และ 5 | ผ่าน |
| Quantity ไม่ถูกต้อง | ปฏิเสธ 0, 6, -1 และ 1.5 โดยไม่สร้าง order | ผ่าน |
| Input ผิดรูปแบบ | ปฏิเสธ `null`, string, object ว่าง, field หาย, ชนิดข้อมูลผิด และ `NaN` | ผ่าน |
| Actor ผิดรูปแบบ | ปฏิเสธ actor ที่เป็น `null`, ตัวเลข หรือค่าว่าง | ผ่าน |
| ไม่พบสินค้า | ปฏิเสธและไม่เหลือ order ค้าง | ผ่าน |
| Transaction และ snapshot | item insert ล้มเหลวแล้ว rollback; ข้อมูลชื่อ/ราคาเดิมไม่เปลี่ยนเมื่อสินค้าใน catalog เปลี่ยน | ผ่าน |
| Ownership และ order ID | ผู้ใช้อื่นอ่าน/ยกเลิกไม่ได้ และ ID ที่ไม่มีอยู่ได้ `order_not_found` โดยข้อมูลไม่เปลี่ยน | ผ่าน |
| State transition | เจ้าของยกเลิก `pending` ได้ แต่ยกเลิกซ้ำหรือยกเลิก `confirmed` ไม่ได้ | ผ่าน |
| Database constraints | ลบ order แล้วลบ item ตาม; DB ปฏิเสธ quantity ผิดและสถานะที่ไม่รองรับ | ผ่าน |

## ข้อจำกัด
ผลตรวจครอบคลุมเฉพาะ service และฐานข้อมูลด้วยข้อมูลจำลอง ยังไม่ได้ยืนยัน API, routing หรือการเข้าสู่ระบบ (authentication) ของจริง
