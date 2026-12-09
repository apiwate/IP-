# Week 7 Authentication Demo Contract

Status: PROPOSED — local teaching fixture only

---

## Endpoint: `GET /api/v1/week7/demo/products`

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี (Unauthenticated) | `401` | `{"error":{"code":"UNAUTHENTICATED"}}` | ข้อมูลรายการ resources (`res-201`, `res-202`), session/token details, stack trace |
| มี cookie แต่ไม่รู้จัก (`unknown`) | ไม่ระบุตัวตน (Unknown session) | `401` | `{"error":{"code":"UNAUTHENTICATED"}}` | ข้อมูลรายการ resources, ข้อมูลผู้ใช้ในระบบ, reason ที่เจาะจงเกินไป |
| มี cookie ที่ถูกต้อง (Valid session) | `buyer` | `200` | `{"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]}` | password/hash, session token, ข้อมูลส่วนตัวของ user อื่น, internal DB fields |
| มี cookie ที่ถูกต้อง (Valid session) | `admin` | `200` | `{"data":[{"id":"res-201","code":"ADP-USB-C-01","name":"USB-C Adapter"},{"id":"res-202","code":"KBD-WL-02","name":"Wireless Keyboard"}]}` | password/hash, session token, internal DB fields |

---

## Endpoint: `GET /api/v1/week7/demo/admin/audit`

| Cookie / session | ผู้ใช้ / role | Status ที่คาด | Response body ที่คาด | ข้อมูลที่ห้ามคืน |
| --- | --- | --- | --- | --- |
| ไม่มี cookie | ไม่มี (Unauthenticated) | `401` | `{"error":{"code":"UNAUTHENTICATED"}}` | ข้อมูลสถานะสิทธิ์ (`allowed`), ข้อมูล admin audit logs, stack trace |
| มี cookie แต่ไม่รู้จัก (`unknown`) | ไม่ระบุตัวตน (Unknown session) | `401` | `{"error":{"code":"UNAUTHENTICATED"}}` | ข้อมูลสถานะสิทธิ์ (`allowed`), ข้อมูลผู้ใช้ในระบบ, stack trace |
| มี cookie ที่ถูกต้อง (Valid session) | `buyer` | `403` | `{"error":{"code":"FORBIDDEN"}}` | ข้อมูลสถานะสิทธิ์ (`"allowed":true`), ข้อมูลเฉพาะของ admin, รายชื่อ role ทั้งหมดในระบบ |
| มี cookie ที่ถูกต้อง (Valid session) | `admin` | `200` | `{"data":{"allowed":true}}` | password/hash, session token, secret keys, internal system config |

**คำอธิบายรายบุคคล**

ระบบตรวจสอบหลักๆ 2 อย่าง คือ การยืนยันตัวตนเเละการตรวจสอบสิทธิ์:

การยืนยันตัวตน (Authentication — เช็ค Cookie / Session): ตรวจว่ามี cookie ส่งมาไหม และ session นั้นมีอยู่จริง/ถูกต้องในระบบหรือเปล่า ถ้าไม่มีหรือเป็น unknown จะปัดตกทันทีด้วย 401 (UNAUTHENTICATED)

การตรวจสอบสิทธิ์ (Authorization / RBAC — เช็ค Role): เมื่อผ่านข้อ 1 แล้ว จะดูว่า role ของผู้ใช้ตรงกับสิทธิ์ที่ endpoint นั้นต้องการไหม เช่น /admin/audit ยอมรับเฉพาะ admin ถ้าเป็น buyer จะได้ 403 (FORBIDDEN) ส่วน /products ยอมรับทั้ง buyer และ admin

ข้อจำกัด: เป็นข้อเสนอ demo เท่านั้น ยังไม่ได้รับรอง ไม่ใช่ระบบ login จริง และไม่มีการส่ง contract นี้ให้ Web ใช้