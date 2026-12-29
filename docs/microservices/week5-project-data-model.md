Markdown template — เติมข้อมูลของกลุ่ม

# Week 5 — Project scope and data model
- Group:
- Selected topic:
- In scope:
- Out of scope:
- Actors:
- Main user flow:
- Business rules (3):
- Failure cases (at least 2):
- Resource entity:
- Fields and types:
- Primary key:
- Unique/NOT NULL constraints and reasons:
- Future relationship to the main transaction:
- Open questions for instructor:

ตัวอย่างการเขียน — Mini E-commerce (ข้อมูลสมมติ)

# Week 5 — Project scope and data model
- Group: กลุ่มตัวอย่าง
- Selected topic: Mini E-commerce
- In scope: แสดงสินค้า เพิ่มสินค้าลงตะกร้า และสร้างคำสั่งซื้อ
- Out of scope: ชำระเงินจริงและจัดส่งสินค้า
- Actors: ลูกค้าเลือกซื้อสินค้า; ผู้ดูแลจัดการสินค้า
- Main user flow: เลือกสินค้า → เพิ่มลงตะกร้า → ยืนยันคำสั่งซื้อ
- Business rules (3):
  1. สั่งได้เฉพาะสินค้าที่เปิดขาย
  2. จำนวนที่สั่งต้องมากกว่า 0
  3. จำนวนที่สั่งต้องไม่เกินสินค้าคงเหลือ
- Failure cases (at least 2): สั่งสินค้าที่ปิดขาย; สั่งเกินจำนวนคงเหลือ
- Resource entity: สินค้า เช่น สมุดบันทึก รหัส NOTE-001
- Fields and types: id:string, code:string, name:string, isActive:boolean, createdAt:Date
- Primary key: id ใช้ระบุสินค้าแต่ละรายการ
- Unique/NOT NULL constraints and reasons: code ห้ามซ้ำเพื่อแยกรหัสสินค้า; name ต้องมีค่าเพื่อแสดงชื่อสินค้า
- Future relationship to the main transaction: รายการสั่งซื้อในอนาคตอ้างถึง resources.id
- Open questions for instructor: ควรจัดเก็บราคาและจำนวนคงเหลืออย่างไรในขั้นตอนถัดไป?

หมายเหตุ: Week 5 ออกแบบตาราง resources; ราคา สินค้าคงเหลือ ตะกร้า และคำสั่งซื้อต้องออกแบบเพิ่มเติมในอนาคต
