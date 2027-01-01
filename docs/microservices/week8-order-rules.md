
# Week 8 Order Rules

## 1. Goal

ระบุพฤติกรรมการสร้างคำสั่งซื้อที่ต้องการ รวมถึงการอ่านและยกเลิกคำสั่งซื้อ

## 2. Trusted Inputs

- productId และ quantity เป็นข้อมูลจากผู้ใช้
  จึงต้องตรวจสอบก่อนนำไปใช้งาน
- productNameSnapshot และ unitPriceCents
  ต้องอ่านจากฐานข้อมูล products เท่านั้น
- ownerId ต้องมาจาก trusted auth context
  ไม่รับ ownerId จากข้อมูลที่ client ส่งมา

## 3. Rules

1. quantity ต้องเป็นจำนวนเต็มตั้งแต่ 1 ถึง 5 
2. quantity ที่เป็น 0, 6, ค่าติดลบ หรือทศนิยม ต้องถูกปฏิเสธ
3. ถ้าไม่พบ productId ในฐานข้อมูล ให้ปฏิเสธด้วย product_not_found
4. ตัว Order ใหม่ต้องมีสถานะ pending
5. การสร้าง orders และ order_items ต้องทำสำเร็จพร้อมกัน
6. หากบันทึก order_items ไม่สำเร็จ ต้อง rollback ทั้ง transaction

## 4. Transaction Boundary

ภายใน transaction เดียวกันจะมี :

1. จะต้องสร้าง Order โดยกำหนด ownerId จาก actorId
2. กำหนดสถานะเริ่มต้นเป็น pending
3. อ่านชื่อและราคาสินค้าจาก products 
4. บันทึกชื่อและราคาลง order_items เป็น snapshot

ถ้าไม่พบสินค้า หรือบันทึก order_items ไม่สำเร็จ
ต้อง rollback และจะต้องไม่เหลือ Order ที่สร้างค้างไว้

## 5. Price Snapshot

- productNameSnapshot คือชื่อสินค้าตอนสั่งซื้อ
- unitPriceCents คือราคาต่อหน่วยตอนสั่งซื้อ
- ข้อมูลทั้งสองค่าต้องมาจาก products ในฐานข้อมูล
- เมื่อมีการแก้ไขชื่อหรือราคาสินค้าภายหลัง
  Order เก่าต้องเก็บข้อมูลเดิมไว้

## 6. Ownership

- เจ้าของ Order เท่านั้นที่สามารถอ่านหรือยกเลิกได้
- ตรวจสอบโดยเปรียบเทียบ order.ownerId กับ actorId
- หากผู้ใช้อื่นพยายามเข้าถึง Order
  ให้ปฏิเสธด้วย order_not_found
- การปฏิเสธต้องไม่ทำให้ข้อมูลในฐานข้อมูลเปลี่ยนแปลง

## 7. State Transition

| สถานะเดิม | การกระทำ | ผลลัพธ์ |
|---|---|---|
| pending | เจ้าของยกเลิก | cancelled |
| confirmed | เจ้าของยกเลิก | invalid_transition |
| cancelled | เจ้าของยกเลิกซ้ำ | invalid_transition |

## 8. Acceptance Test Cases

| Case | Input | Expected result | Must not happen |
|---|---|---|---|
| 1. Quantity = 1 | สั่งสินค้า 1 ชิ้น | created และ pending | ห้ามใช้ราคาจาก client |
| 2. Quantity = 5 | สั่งสินค้า 5 ชิ้น | created และ pending | ห้ามปฏิเสธค่า 5 |
| 3. Quantity ไม่ถูกต้อง | 0, 6, -1, 1.5 | invalid_input | ห้ามสร้าง Order |
| 4. ไม่พบสินค้า | productId ที่ไม่มีใน DB | product_not_found | ห้ามเหลือ Order ค้าง |
| 5. ป้องกันการปลอมราคา | client ส่ง priceCents = 1 | ใช้ราคาจาก DB | ห้ามบันทึกราคา 1 |
| 6. Price Snapshot | เปลี่ยนชื่อและราคาสินค้าภายหลัง | Order เก็บค่าเดิม | ห้ามเปลี่ยน snapshot เดิม |
| 7. เจ้าของยกเลิก | เจ้าของยกเลิก pending | cancelled | ห้ามกระทบ Order อื่น |
| 8. ผู้ใช้อื่นเข้าถึง | ผู้ใช้ที่ไม่ใช่เจ้าของอ่านหรือยกเลิก | order_not_found | ห้ามเปิดเผยข้อมูล |
| 9. สถานะไม่อนุญาต | ยกเลิก confirmed หรือ cancelled | invalid_transition | ห้ามเปลี่ยนสถานะ |
| 10. Insert ล้มเหลว | บันทึก order_items ไม่สำเร็จ | rollback | ห้ามเหลือ Order ค้าง |
