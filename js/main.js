/* ==========================================================================
   PEA REQUEST - Client-side Interaction & LocalStorage State
   File: assets/js/main.js
   ========================================================================== */

(() => {
  const API_URL =
    "https://script.google.com/macros/s/AKfycbyExrQY-weJmAJ-HJ6-bUybTrsX0R6TFnAS_sDgbpHcGOUiKaR6JCLjsIFbOVaG5igv/exec";
  const STORAGE_KEY = "pea_request_records_v1";

  const seedRequests = [
    {
      id: "PEA-69001",
      trackingCode: "PEA-69001",
      service: "ขอใช้ไฟฟ้าใหม่ / เพิ่มขนาดมิเตอร์",
      fullname: "สมชาย ใจดี",
      phone: "081-234-5678",
      location: "ต.คอหงส์ อ.หาดใหญ่ จ.สงขลา",
      status: "อยู่ระหว่างสำรวจพื้นที่",
      createdAt: "2026-12-18"
    }
  ];

  function loadRequests() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(seedRequests));
        return [...seedRequests];
      }
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [...seedRequests];
    } catch {
      return [...seedRequests];
    }
  }

  function saveRequests(records) {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
    } catch {
      // Ignore storage quota errors in restricted contexts
    }
  }

  function escapeHtml(value) {
    return String(value ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function initNavigation() {
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.querySelector(".main-nav");
    if (!toggle || !nav) return;

    const closeMenu = () => {
      nav.classList.remove("is-open");
      toggle.setAttribute("aria-expanded", "false");
    };

    if (!toggle.dataset.peaNavBound) {
      toggle.dataset.peaNavBound = "1";
      toggle.addEventListener("click", () => {
        const isOpen = nav.classList.toggle("is-open");
        toggle.setAttribute("aria-expanded", String(isOpen));
      });
    }

    nav.querySelectorAll(".nav-link").forEach((link) => {
      link.addEventListener("click", closeMenu);
    });

    document.addEventListener("pointerdown", (event) => {
      if (window.innerWidth > 768) return;
      const target = event.target;
      if (!(target instanceof Node)) return;
      if (!nav.contains(target) && !toggle.contains(target)) {
        closeMenu();
      }
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu();
    });

    window.addEventListener("resize", () => {
      if (window.innerWidth > 768) closeMenu();
    });
  }

  function initModalSystem() {
    const modal = document.getElementById("pea-modal");
    const modalTitle = document.getElementById("modal-title");
    const modalBody = document.getElementById("modal-body");
    if (!modal || !modalTitle || !modalBody) return;

    let lastFocused = null;

    const openModal = (mode, presetService = "") => {
      lastFocused = document.activeElement;
      if (mode === "track") {
        modalTitle.textContent = "ติดตามสถานะคำร้อง";
        modalBody.innerHTML = renderTrackView();
        bindTrackForm();
      } else if (mode === "staff") {
        modalTitle.textContent = "รายการคำร้องสำหรับเจ้าหน้าที่";
        modalBody.innerHTML = renderStaffView(loadRequests(), true);
        bindStaffActions();
        syncRemoteRequestsInModal();
      } else {
        modalTitle.textContent = "ยื่นคำร้องออนไลน์";
        modalBody.innerHTML = renderRequestForm(presetService);
        bindRequestForm();
      }

      modal.hidden = false;
      document.body.style.overflow = "hidden";
    };

    const closeModal = () => {
      modal.hidden = true;
      document.body.style.overflow = "";
      if (lastFocused && typeof lastFocused.focus === "function") {
        lastFocused.focus();
      }
    };

    document.querySelectorAll("[data-open-modal]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const mode = btn.getAttribute("data-open-modal") || "request";
        const service = btn.getAttribute("data-service") || "";
        openModal(mode, service);
      });
    });

    modal.querySelectorAll("[data-close-modal]").forEach((el) => {
      el.addEventListener("click", closeModal);
    });

    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape" && !modal.hidden) closeModal();
    });

    function renderRequestForm(presetService) {
      const services = [
        "ขอใช้ไฟฟ้าใหม่ / เพิ่มขนาดมิเตอร์",
        "ย้ายจุดติดตั้ง / เปลี่ยนชื่อผู้ใช้ไฟ",
        "ตรวจสอบระบบจำหน่ายและบำรุงรักษา"
      ];
      const options = services
        .map(
          (s) =>
            `<option value="${escapeHtml(s)}"${s === presetService ? " selected" : ""}>${escapeHtml(s)}</option>`
        )
        .join("");

      return `
        <form id="pea-request-form" class="pea-form">
          <label class="pea-field">
            <span>ประเภทคำร้อง</span>
            <select name="service" required>${options}</select>
          </label>
          <label class="pea-field">
            <span>ชื่อ-นามสกุล ผู้ยื่นคำร้อง</span>
            <input type="text" name="fullname" required placeholder="ระบุชื่อ-นามสกุล" />
          </label>
          <label class="pea-field">
            <span>หมายเลขโทรศัพท์</span>
            <input type="tel" name="phone" required placeholder="เช่น 08X-XXX-XXXX" />
          </label>
          <label class="pea-field">
            <span>สถานที่ติดตั้ง / รายละเอียด</span>
            <textarea name="location" rows="3" required placeholder="ระบุบ้านเลขที่ ถนน ตำบล อำเภอ จังหวัด"></textarea>
          </label>
          <div class="pea-form-actions">
            <button type="submit" class="btn-primary">ส่งคำร้อง</button>
          </div>
          <div id="pea-form-result" class="pea-result" aria-live="polite"></div>
        </form>
      `;
    }

    function bindRequestForm() {
      const form = document.getElementById("pea-request-form");
      const result = document.getElementById("pea-form-result");
      if (!form || !result) return;

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const data = new FormData(form);
        const records = loadRequests();
        const nextCode = `PEA-${69000 + records.length + 1}`;
        const entry = {
          id: nextCode,
          trackingCode: nextCode,
          service: String(data.get("service") || ""),
          fullname: String(data.get("fullname") || "").trim(),
          phone: String(data.get("phone") || "").trim(),
          location: String(data.get("location") || "").trim(),
          status: "รับเรื่องแล้ว รอตรวจสอบ",
          createdAt: new Date().toISOString().slice(0, 10)
        };

        records.unshift(entry);
        saveRequests(records);
        form.reset();
        result.innerHTML = `บันทึกคำร้องเรียบร้อย เลขอ้างอิง: <strong>${escapeHtml(entry.id)}</strong>`;
      });
    }

    function renderTrackView() {
      return `
        <form id="pea-track-form" class="pea-form">
          <label class="pea-field">
            <span>เลขอ้างอิงคำร้อง</span>
            <input type="text" name="code" required placeholder="เช่น PEA-69001" />
          </label>
          <div class="pea-form-actions">
            <button type="submit" class="btn-primary">ตรวจสอบสถานะ</button>
          </div>
          <div id="pea-track-result" class="pea-result" aria-live="polite"></div>
        </form>
      `;
    }

    function bindTrackForm() {
      const form = document.getElementById("pea-track-form");
      const result = document.getElementById("pea-track-result");
      if (!form || !result) return;

      form.addEventListener("submit", (event) => {
        event.preventDefault();
        const code = String(new FormData(form).get("code") || "").trim().toUpperCase();
        const found = loadRequests().find(
          (r) => String(r.trackingCode || r.id || "").toUpperCase() === code
        );
        if (!found) {
          result.textContent = "ไม่พบข้อมูลคำร้องตามเลขอ้างอิงที่ระบุ";
          return;
        }
        result.innerHTML = `
          <div><strong>รหัส:</strong> ${escapeHtml(found.trackingCode || found.id)}</div>
          <div><strong>ประเภท:</strong> ${escapeHtml(found.service)}</div>
          <div><strong>ผู้ยื่น:</strong> ${escapeHtml(found.fullname)}</div>
          <div><strong>สถานะ:</strong> ${escapeHtml(found.status)}</div>
        `;
      });
    }

    function renderStaffView(records, isLoadingRemote = false) {
      const rows = (records || [])
        .map(
          (r) => `
            <tr>
              <td>${escapeHtml(r.trackingCode || r.id)}</td>
              <td>${escapeHtml(r.fullname)}</td>
              <td>${escapeHtml(r.service)}</td>
              <td>${escapeHtml(r.status)}</td>
            </tr>
          `
        )
        .join("");

      return `
        <div style="display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:0.5rem;margin-bottom:0.85rem;">
          <span style="font-size:var(--text-sm);color:var(--color-text-muted);">
            ${isLoadingRemote ? "กำลังซิงก์ข้อมูลล่าสุด..." : "แสดงรายการคำร้องล่าสุด"}
          </span>
          <a href="staff.html" class="btn-primary" style="min-height:38px;padding:0.45rem 0.9rem;">
            เปิดหน้าจัดการเจ้าหน้าที่เต็มรูปแบบ
          </a>
        </div>
        <div class="pea-table-wrap">
          <table class="pea-table">
            <thead>
              <tr>
                <th>รหัส</th>
                <th>ผู้ยื่น</th>
                <th>ประเภท</th>
                <th>สถานะ</th>
              </tr>
            </thead>
            <tbody>${rows || `<tr><td colspan="4">ไม่มีรายการคำร้อง</td></tr>`}</tbody>
          </table>
        </div>
      `;
    }

    async function syncRemoteRequestsInModal() {
      try {
        const res = await fetch(API_URL, {
          method: "POST",
          headers: { "Content-Type": "text/plain;charset=utf-8" },
          body: JSON.stringify({ action: "list_requests" })
        });
        if (!res.ok) return;
        const payload = await res.json();
        const list = payload?.records || payload?.items || payload?.data;
        if (!Array.isArray(list) || modal.hidden || modalTitle.textContent !== "รายการคำร้องสำหรับเจ้าหน้าที่") {
          return;
        }
        saveRequests(list);
        modalBody.innerHTML = renderStaffView(list, false);
        bindStaffActions();
      } catch {
        // Keep local fallback rows silently
      }
    }

    function bindStaffActions() {
      // Handled in full dashboard on staff.html
    }
  }

  function initExport() {
    const exportBtn = document.getElementById("export-requests-btn");
    if (!exportBtn) return;

    exportBtn.addEventListener("click", () => {
      const data = JSON.stringify(loadRequests(), null, 2);
      const blob = new Blob([data], { type: "application/json" });
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = "pea-requests-backup.json";
      anchor.click();
      URL.revokeObjectURL(url);
    });
  }

  function initActiveNavOnScroll() {
    const links = Array.from(document.querySelectorAll(".main-nav .nav-link"));
    const sectionLinks = links.filter((link) => {
      const href = link.getAttribute("href") || "";
      return href.startsWith("#") && href.length > 1;
    });
    const sections = sectionLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);

    if (!sectionLinks.length || !sections.length) return;

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (!entry.isIntersecting) return;
          const id = `#${entry.target.id}`;
          sectionLinks.forEach((link) => {
            link.classList.toggle("active", link.getAttribute("href") === id);
          });
        });
      },
      { rootMargin: "-35% 0px -55% 0px" }
    );

    sections.forEach((sec) => observer.observe(sec));
  }

  document.addEventListener("DOMContentLoaded", () => {
    initNavigation();
    initModalSystem();
    initExport();
    initActiveNavOnScroll();
  });
})();