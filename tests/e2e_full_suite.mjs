/**
 * Bộ kiểm thử tự động toàn trình (End-to-End Test Suite) — Mốc G4
 * Kiểm thử trực tiếp 3 tầng đang chạy:
 *   Frontend Vite Proxy (5173) -> Backend Express (5000) -> FastAPI AI Service (8000) -> SQL Server 2022
 *
 * Chạy lệnh: node tests/e2e_full_suite.mjs
 */

import { execFileSync } from 'child_process';

const API_BASE = process.env.E2E_API_BASE || 'http://localhost:5173/api';
const AI_BASE = process.env.E2E_AI_BASE || 'http://localhost:8000';

const results = [];
const cleanup = {
  appointmentIds: [],
  scheduleIds: [],
  userEmails: [],
};

async function req(url, opts = {}) {
  const t0 = performance.now();
  const res = await fetch(url, {
    ...opts,
    headers: { 'Content-Type': 'application/json', ...(opts.headers || {}) },
  });
  const ms = Math.round((performance.now() - t0) * 10) / 10;
  let data = null;
  try {
    data = await res.json();
  } catch {
    data = null;
  }
  return { status: res.status, data, ms };
}

async function runTest(id, name, fn) {
  const t0 = performance.now();
  try {
    const detail = await fn();
    const ms = Math.round((performance.now() - t0) * 10) / 10;
    results.push({ id, name, status: 'PASS', ms, detail });
    console.log(`[PASS] ${id} (${ms}ms) — ${name} | ${detail}`);
  } catch (err) {
    const ms = Math.round((performance.now() - t0) * 10) / 10;
    results.push({ id, name, status: 'FAIL', ms, detail: err.message });
    console.error(`[FAIL] ${id} (${ms}ms) — ${name} | ${err.message}`);
  }
}

function assert(cond, msg) {
  if (!cond) throw new Error(msg);
}

async function main() {
  console.log('============================================================================');
  console.log('BẮT ĐẦU KIỂM THỬ TOÀN TRÌNH 3 TẦNG (FRONTEND -> EXPRESS -> FASTAPI -> SQL SERVER)');
  console.log('============================================================================');

  let patient1Token = '';
  let patient2Token = '';
  let doctor5Token = '';
  let adminToken = '';
  let tempAptIdForCancel = null;
  let tempAptIdForDoctorFlow = null;

  // TC-01: Health Check 3 tầng
  await runTest('TC-01', 'Health check 3 tầng (Vite Proxy -> Express/SQL Server & FastAPI)', async () => {
    const h1 = await req(`${API_BASE}/health`);
    const h2 = await req(`${AI_BASE}/health`);
    assert(h1.status === 200 && h1.data?.status === 'OK', `Backend health fail: ${h1.status}`);
    assert(h2.status === 200 && h2.data?.status === 'OK', `FastAPI health fail: ${h2.status}`);
    return `DB=${h1.data.database.databaseName} (${h1.ms}ms), AI=${h2.data.modelName} Acc=${(h2.data.testAccuracy * 100).toFixed(2)}% (${h2.ms}ms)`;
  });

  // TC-02: Dữ liệu công khai 8 chuyên khoa & 16 bác sĩ
  await runTest('TC-02', 'Truy vấn công khai 8 chuyên khoa & 16 bác sĩ kèm slot trống gần nhất', async () => {
    const s = await req(`${API_BASE}/specialties`);
    const d = await req(`${API_BASE}/doctors`);
    assert(s.status === 200 && s.data.data.length === 8, `Expected 8 specialties, got ${s.data?.data?.length}`);
    assert(d.status === 200 && d.data.data.length >= 16, `Expected >=16 doctors, got ${d.data?.data?.length}`);
    return `8 chuyên khoa (${s.ms}ms), ${d.data.data.length} bác sĩ (${d.ms}ms)`;
  });

  // TC-03: Đăng ký bệnh nhân mới & chống trùng email/SĐT
  const tempEmail = `test_e2e_${Date.now()}@gmail.com`;
  const tempPhone = `098${String(Date.now()).slice(-7)}`;
  await runTest('TC-03', 'Đăng ký Bệnh nhân mới (FR-AUTH-01) & chặn trùng email/SĐT (409)', async () => {
    const r1 = await req(`${API_BASE}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Người Dùng Kiểm Thử E2E',
        email: tempEmail,
        phone: tempPhone,
        password: 'password123',
        dateOfBirth: '2000-06-15',
        gender: 'Nam',
      }),
    });
    assert(r1.status === 201 && r1.data.token, `Register failed: ${r1.status}`);
    cleanup.userEmails.push(tempEmail);

    const r2 = await req(`${API_BASE}/auth/register`, {
      method: 'POST',
      body: JSON.stringify({
        fullName: 'Trùng Email',
        email: tempEmail,
        phone: '0989999888',
        password: 'password123',
      }),
    });
    assert(r2.status === 409, `Expected 409 on duplicate email, got ${r2.status}`);
    return `Tạo mới 201 (${r1.ms}ms), chặn trùng 409`;
  });

  // TC-04: Đăng nhập xác thực bcrypt & JWT (đúng / sai mật khẩu)
  await runTest('TC-04', 'Đăng nhập xác thực bcrypt & JWT (FR-AUTH-02, NFR-SEC-01/02)', async () => {
    const wrong = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'nguyenvanan@gmail.com', password: 'wrongpassword' }),
    });
    assert(wrong.status === 401, `Expected 401 wrong password, got ${wrong.status}`);

    const p1 = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'nguyenvanan@gmail.com', password: 'password' }),
    });
    const p2 = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'tranthibinh@gmail.com', password: 'password' }),
    });
    const d5 = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'bs.thanhcong@phongkhamai.vn', password: 'password' }),
    });
    const adm = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'admin@phongkhamai.vn', password: 'password' }),
    });

    assert(p1.status === 200 && p2.status === 200 && d5.status === 200 && adm.status === 200, 'Demo logins failed');
    patient1Token = p1.data.token;
    patient2Token = p2.data.token;
    doctor5Token = d5.data.token;
    adminToken = adm.data.token;
    return `Sai MK -> 401; Đúng MK -> 200 cho 3 vai trò PATIENT/DOCTOR/ADMIN`;
  });

  // TC-05: Phân quyền RBAC
  await runTest('TC-05', 'Kiểm soát phân quyền RBAC (FR-AUTH-03, NFR-SEC-03)', async () => {
    const r1 = await req(`${API_BASE}/appointments/manage`, {
      headers: { Authorization: `Bearer ${patient1Token}` },
    });
    const r2 = await req(`${API_BASE}/admin/dashboard`, {
      headers: { Authorization: `Bearer ${doctor5Token}` },
    });
    const r3 = await req(`${API_BASE}/appointments/my`);
    assert(r1.status === 403, `Patient->manage expected 403, got ${r1.status}`);
    assert(r2.status === 403, `Doctor->admin expected 403, got ${r2.status}`);
    assert(r3.status === 401, `No token expected 401, got ${r3.status}`);
    return `No-JWT -> 401; PATIENT->/manage -> 403; DOCTOR->/admin -> 403`;
  });

  // Chuẩn bị danh sách slot trống cách hiện tại >= 3 giờ (đảm bảo hợp lệ cho cả đặt lịch BR-03 và tự hủy BR-04)
  const doc6SlotsRes = await req(`${API_BASE}/doctors/6/slots`);
  const minFutureMs = Date.now() + 3 * 3600 * 1000;
  const doc6OpenSlots = doc6SlotsRes.data.data.filter(
    (s) => !s.isBooked && !s.isLocked && !s.isPast && new Date(`${s.workDate}T${s.startTime}:00`).getTime() > minFutureMs
  );
  const slotSingle = doc6OpenSlots[0];
  const slotRace = doc6OpenSlots[1];

  // TC-06: Đặt lịch khám hợp lệ (201) & xác minh khóa slot
  await runTest('TC-06', 'Đặt lịch khám hợp lệ & cập nhật khóa khung giờ 30 phút (FR-PAT-04)', async () => {
    const res = await req(`${API_BASE}/appointments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({
        doctorId: 6,
        timeSlotId: slotSingle.id,
        symptomsNote: 'Kiểm thử đặt lịch hợp lệ TC-06 qua API',
        source: 'DIRECT',
      }),
    });
    assert(res.status === 201, `Booking failed: ${res.status} ${JSON.stringify(res.data)}`);
    tempAptIdForCancel = res.data.data.id;
    cleanup.appointmentIds.push(tempAptIdForCancel);

    const checkSlots = await req(`${API_BASE}/doctors/6/slots?date=${slotSingle.workDate}`);
    const bookedSlot = checkSlots.data.data.find((s) => s.id === slotSingle.id);
    assert(bookedSlot?.isBooked === true, 'Slot did not flip to isBooked=true');
    return `201 Created (${res.data.data.appointmentCode}, ${res.ms}ms), isBooked=true`;
  });

  // TC-07: Kiểm thử Race Condition đồng thời (2 bệnh nhân đặt CÙNG 1 slot cùng lúc!)
  await runTest('TC-07', 'Kiểm thử Race Condition đặt trùng đồng thời 2 bệnh nhân (BR-01, NFR-REL-01)', async () => {
    const [b1, b2] = await Promise.all([
      req(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${patient1Token}` },
        body: JSON.stringify({
          doctorId: 6,
          timeSlotId: slotRace.id,
          symptomsNote: 'Bệnh nhân 1 đặt đồng thời kiểm thử Race Condition',
        }),
      }),
      req(`${API_BASE}/appointments`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${patient2Token}` },
        body: JSON.stringify({
          doctorId: 6,
          timeSlotId: slotRace.id,
          symptomsNote: 'Bệnh nhân 2 đặt đồng thời kiểm thử Race Condition',
        }),
      }),
    ]);

    const statuses = [b1.status, b2.status].sort((a, b) => a - b);
    assert(statuses[0] === 201 && statuses[1] === 409, `Expected [201, 409], got [${statuses.join(', ')}]`);

    const winner = b1.status === 201 ? b1 : b2;
    const winnerToken = b1.status === 201 ? patient1Token : patient2Token;
    cleanup.appointmentIds.push(winner.data.data.id);

    // Hủy lại lịch thắng cuộc ngay để trả slot
    await req(`${API_BASE}/appointments/${winner.data.data.id}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${winnerToken}` },
      body: JSON.stringify({ reason: 'Dọn dẹp sau kiểm thử Race Condition' }),
    });
    return `Chính xác 1 thành công (201) & 1 xung đột (409 Conflict)`;
  });

  // TC-08: Chống bệnh nhân đặt trùng 2 lịch khác bác sĩ cùng ngày & giờ (BR-02)
  await runTest('TC-08', 'Chống bệnh nhân đặt trùng 2 lịch cùng khung giờ (BR-02)', async () => {
    // Tìm 1 slot của bác sĩ khác (BS 8) có cùng ngày & startTime với slotSingle mà patient1 vừa đặt ở TC-06
    const doc8Slots = await req(`${API_BASE}/doctors/8/slots?date=${slotSingle.workDate}`);
    const sameTimeSlot = doc8Slots.data.data.find(
      (s) => s.startTime === slotSingle.startTime && !s.isBooked && !s.isLocked
    );
    assert(Boolean(sameTimeSlot), 'Không tìm thấy slot cùng giờ ở BS 8 để test BR-02');

    const res = await req(`${API_BASE}/appointments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({
        doctorId: 8,
        timeSlotId: sameTimeSlot.id,
        symptomsNote: 'Thử đặt bác sĩ khác trùng giờ đã đặt (BR-02)',
      }),
    });
    assert(res.status === 409, `Expected 409 for personal time conflict (BR-02), got ${res.status}`);
    return `Chặn đặt trùng cá nhân thành công (HTTP 409)`;
  });

  // TC-09: Hủy lịch hẹn & tự động giải phóng khung giờ (BR-04, BR-05)
  await runTest('TC-09', 'Bệnh nhân hủy lịch hợp lệ & tự động mở lại khung giờ (FR-PAT-06, BR-05)', async () => {
    const res = await req(`${API_BASE}/appointments/${tempAptIdForCancel}/cancel`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({ reason: 'Kiểm thử hủy lịch TC-09' }),
    });
    assert(res.status === 200 && res.data.data.status === 'CANCELLED', `Cancel failed: ${res.status}`);

    const checkSlots = await req(`${API_BASE}/doctors/6/slots?date=${slotSingle.workDate}`);
    const releasedSlot = checkSlots.data.data.find((s) => s.id === slotSingle.id);
    assert(releasedSlot?.isBooked === false, 'Slot was not released after cancel!');
    return `Hủy thành công (200), slot #${slotSingle.id} mở lại isBooked=false`;
  });

  // TC-10: Luồng Bác sĩ duyệt lịch & hoàn thành khám kèm ghi chú (FR-DOC-04)
  await runTest('TC-10', 'Bác sĩ xác nhận (CONFIRMED) & hoàn thành khám (COMPLETED) kèm ghi chú', async () => {
    const doc5Slots = await req(`${API_BASE}/doctors/5/slots`);
    const open5 = doc5Slots.data.data.find((s) => !s.isBooked && !s.isLocked && !s.isPast);
    const bk = await req(`${API_BASE}/appointments`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patient2Token}` },
      body: JSON.stringify({
        doctorId: 5,
        timeSlotId: open5.id,
        symptomsNote: 'Kiểm thử luồng duyệt của BS Võ Thành Công',
        source: 'AI_SUGGESTION',
      }),
    });
    assert(bk.status === 201, `Book doc 5 failed: ${bk.status}`);
    tempAptIdForDoctorFlow = bk.data.data.id;
    cleanup.appointmentIds.push(tempAptIdForDoctorFlow);

    const conf = await req(`${API_BASE}/appointments/${tempAptIdForDoctorFlow}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${doctor5Token}` },
      body: JSON.stringify({ status: 'CONFIRMED' }),
    });
    const comp = await req(`${API_BASE}/appointments/${tempAptIdForDoctorFlow}/status`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${doctor5Token}` },
      body: JSON.stringify({ status: 'COMPLETED', doctorNote: 'Uống nhiều nước ấm, tái khám sau 7 ngày.' }),
    });
    assert(conf.status === 200 && comp.status === 200 && comp.data.data.status === 'COMPLETED', 'Doctor flow failed');
    return `PENDING -> CONFIRMED -> COMPLETED kèm ghi chú bác sĩ thành công`;
  });

  // TC-11: Admin phân ca trực sinh 7 slot 30p, chặn trùng ca & khóa/mở slot (FR-ADM-04)
  await runTest('TC-11', 'Admin phân ca sinh 7 slot 30p, chặn trùng ca (409) & khóa/mở slot', async () => {
    const d = new Date();
    d.setDate(d.getDate() + 14);
    const dateStr = d.toISOString().slice(0, 10);

    const sc = await req(`${API_BASE}/admin/schedules`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ doctorId: 1, workDate: dateStr, shiftType: 'MORNING' }),
    });
    assert(sc.status === 201 && sc.data.data.generatedSlots === 7, `Schedule failed: ${sc.status}`);
    cleanup.scheduleIds.push(sc.data.data.scheduleId);

    const scDup = await req(`${API_BASE}/admin/schedules`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
      body: JSON.stringify({ doctorId: 1, workDate: dateStr, shiftType: 'MORNING' }),
    });
    assert(scDup.status === 409, `Expected 409 duplicate shift, got ${scDup.status}`);

    const listSc = await req(`${API_BASE}/admin/schedules?doctorId=1&date=${dateStr}`, {
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const sid = listSc.data.data[0].slots[0].id;
    const lk1 = await req(`${API_BASE}/admin/slots/${sid}/toggle-lock`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    const lk2 = await req(`${API_BASE}/admin/slots/${sid}/toggle-lock`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(lk1.data.data.isLocked === true && lk2.data.data.isLocked === false, 'Slot toggle lock failed');
    return `Sinh 7 slot (${dateStr}), trùng ca -> 409, khóa/mở slot OK`;
  });

  // TC-12: Đổi mật khẩu & xác thực mật khẩu mới (FR-AUTH-04)
  await runTest('TC-12', 'Đổi mật khẩu (bcrypt) & đăng nhập bằng mật khẩu mới (FR-AUTH-04)', async () => {
    const r1 = await req(`${API_BASE}/auth/change-password`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({ currentPassword: 'password', newPassword: 'TempPassword@99' }),
    });
    const r2 = await req(`${API_BASE}/auth/login`, {
      method: 'POST',
      body: JSON.stringify({ email: 'nguyenvanan@gmail.com', password: 'TempPassword@99' }),
    });
    const r3 = await req(`${API_BASE}/auth/change-password`, {
      method: 'PATCH',
      headers: { Authorization: `Bearer ${r2.data.token}` },
      body: JSON.stringify({ currentPassword: 'TempPassword@99', newPassword: 'password' }),
    });
    assert(r1.status === 200 && r2.status === 200 && r3.status === 200, 'Change password flow failed');
    return `Đổi MK -> 200, Đăng nhập MK mới -> 200, Khôi phục -> 200`;
  });

  // TC-13: AI Tư vấn – Ca cấp cứu 115 (Red-Flag Safety)
  await runTest('TC-13', 'AI Tư vấn sàng lọc dấu hiệu cấp cứu 115 (Red-Flag Safety)', async () => {
    const res = await req(`${API_BASE}/ai/consult`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({
        symptomText: 'Bố em đột ngột đau thắt ngực dữ dội lan tay trái, khó thở cấp và vã mồ hôi',
      }),
    });
    assert(res.status === 200 && res.data.data.isEmergency === true, 'Emergency check failed');
    assert(res.data.data.recommendedDoctors.length === 0, 'Emergency must not suggest outpatient doctors');
    return `isEmergency=true (${res.data.data.generationMode}), 0 BS ngoại trú (${res.ms}ms)`;
  });

  // TC-14: AI Tư vấn – ML 8 chuyên khoa + RAG + SQL Server Doctors + Disclaimer
  await runTest('TC-14', 'AI Tư vấn 3 tầng (Scikit-learn <100ms + RAG <200ms + BS SQL Server)', async () => {
    const res = await req(`${API_BASE}/ai/consult`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${patient1Token}` },
      body: JSON.stringify({
        symptomText: 'Tôi thường xuyên bị ợ chua nóng rát sau xương ức và đau âm ỉ vùng thượng vị sau khi ăn',
      }),
    });
    const d = res.data.data;
    assert(res.status === 200 && d.predictedSpecialty?.code === 'TIEU_HOA', `Expected TIEU_HOA, got ${d.predictedSpecialty?.code}`);
    assert(d.recommendedDoctors.length >= 2, 'Expected >=2 recommended doctors');
    assert(d.disclaimer && d.disclaimer.includes('không thay thế chẩn đoán'), 'Missing disclaimer');
    assert(d.timingsMs && d.timingsMs.mlMs < 100 && d.timingsMs.ragMs < 200, `Latency SLA exceeded: ${JSON.stringify(d.timingsMs)}`);
    return `${d.predictedSpecialty.name} (${(d.confidence * 100).toFixed(1)}%), ML=${d.timingsMs.mlMs}ms, RAG=${d.timingsMs.ragMs}ms, ${d.recommendedDoctors.length} BS`;
  });

  // TC-15: Bảo vệ X-Internal-API-Key & Đồng bộ lại RAG qua Admin
  await runTest('TC-15', 'Bảo vệ X-Internal-API-Key (403) & Admin đồng bộ lại RAG (FR-ADM-06)', async () => {
    const unauth = await req(`${AI_BASE}/internal/ai/consult`, {
      method: 'POST',
      body: JSON.stringify({ symptom_text: 'đau đầu mất ngủ kéo dài' }),
    });
    assert(unauth.status === 403, `Expected 403 without internal key, got ${unauth.status}`);

    const reindex = await req(`${API_BASE}/admin/ai/reindex`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${adminToken}` },
    });
    assert(reindex.status === 200 && reindex.data.data.ragChunks >= 20, 'RAG reindex failed');
    return `Không có key -> 403; Admin Reindex -> 200 (${reindex.data.data.ragChunks} đoạn tri thức)`;
  });

  // Dọn dẹp dữ liệu test tạm trong SQL Server để giữ database mẫu sạch sẽ
  try {
    const sqlStatements = [];
    if (cleanup.appointmentIds.length > 0) {
      const ids = cleanup.appointmentIds.join(',');
      sqlStatements.push(`UPDATE ts SET is_booked = 0 FROM dbo.time_slots ts INNER JOIN dbo.appointments a ON a.time_slot_id = ts.id WHERE a.id IN (${ids});`);
      sqlStatements.push(`DELETE FROM dbo.appointments WHERE id IN (${ids});`);
    }
    if (cleanup.scheduleIds.length > 0) {
      sqlStatements.push(`DELETE FROM dbo.work_schedules WHERE id IN (${cleanup.scheduleIds.join(',')});`);
    }
    if (cleanup.userEmails.length > 0) {
      const emails = cleanup.userEmails.map((e) => `N'${e}'`).join(',');
      sqlStatements.push(`DELETE FROM dbo.users WHERE email IN (${emails});`);
    }
    if (sqlStatements.length > 0) {
      execFileSync(
        'sqlcmd',
        ['-S', 'LAPTOP-TH7348DF', '-U', 'sa', '-P', '123456', '-C', '-I', '-d', 'dat_lich_kham_ai', '-Q', sqlStatements.join(' ')],
        { stdio: 'pipe' }
      );
      console.log('\n[Cleanup] Đã dọn sạch dữ liệu kiểm thử tạm trong SQL Server.');
    }
  } catch (err) {
    console.warn('[Cleanup Warning]', err.message);
  }

  const passed = results.filter((r) => r.status === 'PASS').length;
  const failed = results.filter((r) => r.status === 'FAIL').length;
  console.log('============================================================================');
  console.log(`TỔNG KẾT KIỂM THỬ E2E: ${passed}/${results.length} PASS | ${failed} FAIL`);
  console.log('============================================================================');
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error('Fatal test error:', err);
  process.exit(1);
});
