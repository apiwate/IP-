# Week 5 — Web project flow
- Group:
- Selected topic:
- In scope:
- Out of scope:
- Actors (ไม่เกิน 2):
- Main user flow (1 เส้นทาง):
- Business rules (3 ข้อ):
- Failure cases (อย่างน้อย 2):
- Page outline:
- UI states: success / empty / rejected / network unavailable
- ข้อความและสิ่งที่ผู้ใช้ทำได้ในแต่ละ state:
- DOM map ของหน้าฝึกโหลดข้อมูล:

ตัวอย่างที่กรอกแล้ว — ระบบจองห้อง:
- Group: กลุ่มตัวอย่าง; Selected topic: จองห้อง
- In scope: เลือกห้องและเวลา ส่งคำขอ และดูผล
- Out of scope: ชำระเงินและรายงานสถิติ
- Actors: ผู้จอง, ผู้ดูแลห้อง
- Main user flow: เลือกห้องและเวลา → ส่งคำขอ → เห็นผลการจอง
- Business rules: เวลาเริ่มต้องก่อนเวลาสิ้นสุด; ห้องต้องพร้อมให้จอง; ห้ามจองเวลาทับรายการที่ยืนยันแล้ว
- Failure cases: เวลาทับกัน; เชื่อมต่อไม่ได้
- Page outline: ชื่อหน้า → เลือกห้องและเวลา → ปุ่มจอง → พื้นที่แสดงผล
- UI states: success แจ้งจองสำเร็จ; empty แจ้งไม่มีห้อง; rejected แจ้งเวลาทับและให้เลือกใหม่; network unavailable แจ้งเชื่อมต่อไม่ได้และให้ลองอีกครั้ง
- DOM map หน้าฝึก: main ครอบหน้า, h1 แสดงหัวข้อ, button โหลดข้อมูล, pre แสดงผล

คำอธิบายเพิ่มจากผู้สอน
ตรวจความเข้าใจรายคน โดยให้ผู้เรียนอธิบายผลของตนและแก้ไขตามผลตรวจ
