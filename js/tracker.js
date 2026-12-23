(() => {
  const STORAGE_KEY = "pea_request_records_v1";
  const modal = document.getElementById("pea-modal");
  const modalTitle = document.getElementById("modal-title");
  const modalBody = document.getElementById("modal-body");

  function loadRecords() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "[]");
      return Array.isArray(raw) ? raw : [];
    } catch {
      return [];
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function normalizePhone(raw) {
    let digits = String(raw || "").replace(/\D+/g, "");
    if (digits.startsWith("66") && digits.length === 11) {
      digits = "0" + digits.slice(2);
    }
    return digits;
  }

  function maskPhone(raw) {
    const d = normalizePhone(raw);
    if (d.length < 7) return raw || "-";
    return `${d.slice(0, 3)}-XXX-${d.slice(-4)}`;
  }

  function findMatches(records, rawQuery) {
    const trimmed = String(rawQuery || "").trim();
    const upperCode = trimmed.toUpperCase();

    if (/^[A-Z0-9]{10}$/.test(upperCode)) {
      return {
        mode: "code",
        query: upperCode,
        matches: records.filter(
          (r) => String(r?.trackingCode || r?.id || "").trim().toUpperCase() === upperCode
        )
      };
    }

    const phone = normalizePhone(trimmed);
    if (/^0\d{8,9}$/.test(phone)) {
      return {
        mode: "phone",
        query: phone,
        matches: records.filter((r) => normalizePhone(r?.phone) === phone)
      };
    }

    return { mode: "invalid", query: trimmed, matches: [] };
  }

  function renderTrackResult(rawQuery) {
    const out = document.getElementById("track-result");
    if (!out) return;

    const { mode, query, matches } = findMatches(loadRecords(), rawQuery);

    if (mode === "invalid") {
      out.innerHTML = `<p style="color:#991B1B;margin:0;">กรุณากรอกรหัสติดตาม 10 หลัก หรือเบอร์โทรศัพท์ (เช่น 0812345678)</p>`;
      return;
    }

    if (!matches.length) {
      const target = `track.html?track=${encodeURIComponent(query)}`;
      out.innerHTML =
        `<p style="margin:0 0 0.5rem;">ไม่พบคำร้องสำหรับ <strong>${escapeHtml(mode === "phone" ? maskPhone(query) : query)}</strong> ในเบราว์เซอร์นี้</p>` +
        `<a href="${target}" class="btn-outline" style="padding:0.35rem 0.75rem;">เปิดหน้าติดตามคำร้อง</a>`;
      return;
    }

    if (mode === "phone" && matches.length > 1) {
      out.innerHTML = `
        <div style="display:grid;gap:0.5rem;">
          <div>พบ <strong>${matches.length}</strong> คำร้องของเบอร์ ${escapeHtml(maskPhone(query))}</div>
          ${matches.map((r) => {
            const code = r.trackingCode || r.id || "";
            const url = `track.html?track=${encodeURIComponent(code)}`;
            return `
              <div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;padding:0.55rem 0.7rem;border:1px solid #E5E0EA;border-radius:8px;background:#FAF8FC;">
                <div>
                  <strong>${escapeHtml(code)}</strong> · ${escapeHtml(r.service || "-")}
                  <div style="font-size:0.8rem;color:#5E5566;">${escapeHtml(r.status || "รับเรื่องแล้ว รอตรวจสอบ")}</div>
                </div>
                <a href="${url}" class="btn-primary" style="padding:0.35rem 0.7rem;">ดูไทม์ไลน์</a>
              </div>
            `;
          }).join("")}
        </div>
      `;
      return;
    }

    const found = matches[0];
    const code = found.trackingCode || found.id || "";
    const detailUrl = `track.html?track=${encodeURIComponent(code)}`;
    const mapsLink = found.pin?.googleMapsUrl
      ? `<a href="${escapeHtml(found.pin.googleMapsUrl)}" target="_blank" rel="noopener noreferrer">เปิด Google Maps</a>`
      : "-";

    out.innerHTML = `
      <div style="display:grid;gap:0.4rem;">
        <div><strong>รหัสติดตาม:</strong> ${escapeHtml(code)}</div>
        <div><strong>ประเภทคำร้อง:</strong> ${escapeHtml(found.service || "-")}</div>
        <div><strong>ผู้ยื่นคำร้อง:</strong> ${escapeHtml(found.fullname || "-")} (${escapeHtml(mode === "phone" ? maskPhone(found.phone) : (found.phone || "-"))})</div>
        <div><strong>สถานะปัจจุบัน:</strong> ${escapeHtml(found.status || "รับเรื่องแล้ว รอตรวจสอบ")}</div>
        <div><strong>วันที่ยื่น:</strong> ${escapeHtml(found.createdAt || "-")}</div>
        <div><strong>ตำแหน่ง:</strong> ${mapsLink}</div>
        <div style="margin-top:0.35rem;">
          <a href="${detailUrl}" class="btn-primary" style="padding:0.45rem 0.85rem;">ดูไทม์ไลน์เต็มในหน้าติดตาม</a>
        </div>
      </div>
    `;
  }

  function openTrackModal(initialQuery = "") {
    if (!modal || !modalTitle || !modalBody) {
      const target = initialQuery
        ? `track.html?track=${encodeURIComponent(initialQuery.trim())}`
        : "track.html";
      window.location.href = target;
      return;
    }

    modalTitle.textContent = "ติดตามสถานะคำร้อง";
    modalBody.innerHTML = `
      <form id="track-code-form" style="display:grid;gap:0.75rem;">
        <label class="pea-field">
          <span>รหัสติดตามคำร้อง (10 หลัก) หรือเบอร์โทรศัพท์</span>
          <input
            id="track-code-input"
            type="text"
            maxlength="20"
            value="${escapeHtml(initialQuery)}"
            placeholder="เช่น K7M4P9X2R8 หรือ 0812345678"
            style="font-weight:700;"
            required
          />
        </label>
        <div style="display:flex;gap:0.5rem;flex-wrap:wrap;">
          <button type="submit" class="btn-primary">ตรวจสอบสถานะ</button>
          <a href="track.html" class="btn-outline">เปิดหน้าเต็ม</a>
        </div>
      </form>
      <div id="track-result" class="pea-result" style="margin-top:0.85rem;"></div>
    `;
    modal.hidden = false;

    const trackForm = document.getElementById("track-code-form");
    const trackInput = document.getElementById("track-code-input");
    trackForm?.addEventListener("submit", (e) => {
      e.preventDefault();
      renderTrackResult(trackInput?.value || "");
    });

    if (initialQuery) {
      renderTrackResult(initialQuery);
    }
  }

  document.querySelectorAll('[data-open-modal="track"]').forEach((el) => {
    el.addEventListener("click", (e) => {
      if (!modal || !modalTitle || !modalBody) return;
      e.preventDefault();
      openTrackModal("");
    });
  });

  modal?.querySelectorAll("[data-close-modal]").forEach((el) => {
    el.addEventListener("click", () => {
      modal.hidden = true;
    });
  });
})();