// Language switch (English default) and store wiring from config.js.
(function () {
  const KEY = "pcc-lang";
  // Storage can be blocked (private mode, embedded view); the page must still work.
  const store = (area, k, v) => {
    try { return v === undefined ? window[area].getItem(k) : window[area].setItem(k, v); } catch (e) { return null; }
  };
  const saved = store("localStorage", KEY);
  // Guides have one language only (data-fixed-lang). Shared links can pick one with ?lang=vi or ?lang=en.
  const fixed = document.documentElement.dataset.fixedLang;
  const asked = (/[?&]lang=(vi|en)\b/.exec(location.search) || [])[1];
  const lang = fixed || asked || saved || ((navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en");
  document.documentElement.lang = lang;

  function applyLang(l) {
    document.documentElement.lang = l;
    if (!fixed) store("localStorage", KEY, l);
    document.querySelectorAll("img[data-src-en]").forEach((img) => {
      img.src = img.dataset["src" + (l === "vi" ? "Vi" : "En")];
    });
    const sel = document.getElementById("lang");
    if (sel) sel.value = l;
    const t = document.querySelector("title[data-en]");
    if (t) document.title = t.dataset[l];
  }

  // ---- Download picker ----
  const OPTIONS = [
    { key: "x64", re: /_x64-setup\.exe$/i, os: "win",
      t: { en: "Windows 64-bit", vi: "Windows 64-bit" },
      m: { en: "Windows 10 / 11 · most PCs", vi: "Windows 10 / 11 · đa số máy tính" } },
    { key: "x86", re: /_x86-setup\.exe$/i, os: "win",
      t: { en: "Windows 32-bit", vi: "Windows 32-bit" },
      m: { en: "Windows 10 · older 32-bit PCs", vi: "Windows 10 · máy 32-bit đời cũ" } },
    { key: "mac", re: /\.dmg$/i, os: "mac",
      t: { en: "macOS", vi: "macOS" },
      m: { en: "macOS 12+ · Apple Silicon and Intel", vi: "macOS 12+ · chip Apple và Intel" } },
  ];
  const ICONS = {
    win: '<svg class="dl-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M3 5.5 10.5 4.4v7.1H3zM11.5 4.3 21 3v8.5h-9.5zM3 12.5h7.5v7.1L3 18.5zM11.5 12.5H21V21l-9.5-1.3z"/></svg>',
    mac: '<svg class="dl-ico" viewBox="0 0 24 24" fill="currentColor"><path d="M16.4 12.6c0-2.4 2-3.5 2-3.6-1.1-1.6-2.8-1.8-3.4-1.8-1.4-.2-2.8.8-3.5.8-.7 0-1.8-.8-3-.8-1.5 0-3 .9-3.8 2.3-1.6 2.8-.4 7 1.2 9.3.8 1.1 1.7 2.4 2.9 2.3 1.2 0 1.6-.7 3-.7s1.8.7 3 .7c1.3 0 2.1-1.1 2.8-2.3.9-1.3 1.3-2.6 1.3-2.6s-2.5-1-2.5-3.6zM14.1 5.6c.6-.8 1.1-1.9 1-3-1 0-2.1.7-2.8 1.4-.6.7-1.1 1.8-1 2.9 1.1.1 2.1-.6 2.8-1.3z"/></svg>',
  };
  const TXT = {
    title: { en: "Download PC Cleaner", vi: "Tải PC Cleaner" },
    sub: { en: "Free download · choose your computer", vi: "Tải miễn phí · chọn loại máy của bạn" },
    rec: { en: "Recommended", vi: "Khuyên dùng" },
    loading: { en: "Loading the latest version…", vi: "Đang lấy phiên bản mới nhất…" },
    version: { en: "Version", vi: "Phiên bản" },
    win: { en: "Windows: if SmartScreen appears, click “More info” → “Run anyway”.", vi: "Windows: nếu SmartScreen hiện ra, bấm “Thông tin thêm” (More info) → “Vẫn chạy” (Run anyway)." },
    mac: { en: "First launch on macOS", vi: "Mở lần đầu trên macOS" },
    macSteps: {
      en: [
        "Open the .dmg file and drag PC Cleaner into Applications.",
        "Open PC Cleaner. If macOS says “PC Cleaner.app” Not Opened, click Done (not Move to Trash).",
        "Open Apple menu → System Settings → Privacy & Security.",
        "Scroll down to Security and click Open Anyway next to PC Cleaner. The button shows for about an hour after you try to open the app.",
        "Click Open Anyway again and enter your Mac password. You only need to do this once.",
      ],
      vi: [
        "Mở file .dmg, kéo PC Cleaner vào thư mục Applications.",
        "Mở PC Cleaner. Nếu macOS báo “PC Cleaner.app” chưa được mở, bấm Xong (đừng bấm Chuyển vào Thùng rác).",
        "Mở menu Apple → Cài đặt hệ thống → Quyền riêng tư & Bảo mật.",
        "Kéo xuống mục Bảo mật, bấm Vẫn mở cạnh dòng về PC Cleaner. Nút này hiện trong khoảng một giờ sau khi bạn thử mở app.",
        "Bấm Vẫn mở lần nữa rồi nhập mật khẩu máy Mac. Chỉ cần làm một lần.",
      ],
    },
    macWhy: { en: "macOS shows this for apps from outside the App Store that are not yet notarized by Apple. It does not mean the app is harmful.", vi: "macOS hiện thông báo này với ứng dụng ngoài App Store chưa được Apple xác thực, không có nghĩa là ứng dụng có hại." },
    all: { en: "All versions", vi: "Tất cả phiên bản" },
  };
  const L = (o) => o[document.documentElement.lang === "vi" ? "vi" : "en"];
  const fmtSize = (b) => (b / 1048576).toFixed(1) + " MB";
  let latest = null;

  function detectOs() {
    const p = ((navigator.userAgentData && navigator.userAgentData.platform) || navigator.platform || navigator.userAgent || "").toLowerCase();
    if (p.includes("mac")) return "mac";
    if (p.includes("win")) return "x64";
    return "";
  }

  async function loadLatest(S) {
    if (latest) return latest;
    const cached = store("sessionStorage", "pcc-latest");
    if (cached) return (latest = JSON.parse(cached));
    const res = await fetch(S.api_latest, { headers: { Accept: "application/vnd.github+json" } });
    if (!res.ok) throw new Error(res.status);
    const r = await res.json();
    latest = { version: (r.tag_name || "").replace(/^v/, ""), assets: (r.assets || []).map((a) => ({ name: a.name, url: a.browser_download_url, size: a.size })) };
    store("sessionStorage", "pcc-latest", JSON.stringify(latest));
    return latest;
  }

  function openDownloads(S) {
    let d = document.getElementById("dl-dialog");
    if (!d) {
      d = document.createElement("dialog");
      d.id = "dl-dialog";
      d.className = "dl";
      document.body.appendChild(d);
      d.addEventListener("click", (e) => { if (e.target === d) d.close(); });
    }
    const rec = detectOs();
    const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
    const render = (info, failed) => {
      const rows = OPTIONS.map((o) => {
        const asset = info && info.assets.find((a) => o.re.test(a.name));
        const href = asset ? asset.url : S.downloads;
        const meta = L(o.m) + (asset ? " · " + fmtSize(asset.size) : "");
        return '<a class="dl-opt' + (o.key === rec ? " rec" : "") + '" href="' + esc(href) + '"' + (asset ? " download" : ' target="_blank" rel="noopener"') + ">" +
          ICONS[o.os] + '<span class="grow"><span class="t">' + esc(L(o.t)) + '</span><br><span class="m">' + esc(meta) + "</span></span>" +
          (o.key === rec ? '<span class="dl-tag">' + esc(L(TXT.rec)) + "</span>" : "") + '<span class="dl-arrow">↓</span></a>';
      }).join("");
      const ver = info ? L(TXT.version) + " " + esc(info.version) : failed ? "" : esc(L(TXT.loading));
      d.innerHTML = '<div class="dl-head"><div><h3>' + esc(L(TXT.title)) + "</h3><p>" + (ver ? ver + " · " : "") + esc(L(TXT.sub)) + '</p></div><button class="dl-x" aria-label="Close">×</button></div>' +
        '<div class="dl-list">' + rows + "</div>" +
        '<div class="dl-note"><p>' + esc(L(TXT.win)) + "</p>" +
        '<details class="dl-mac"' + (rec === "mac" ? " open" : "") + "><summary>" + esc(L(TXT.mac)) + "</summary><ol>" +
        L(TXT.macSteps).map((x) => "<li>" + esc(x) + "</li>").join("") + "</ol><p>" + esc(L(TXT.macWhy)) + "</p></details>" +
        '<p><a href="' + esc(S.downloads.replace(/\/latest$/, "")) + '" target="_blank" rel="noopener">' + esc(L(TXT.all)) + "</a></p></div>";
      d.querySelector(".dl-x").addEventListener("click", () => d.close());
    };
    render(latest, false);
    if (!d.open) d.showModal();
    if (!latest) loadLatest(S).then((info) => render(info, false)).catch(() => render(null, true));
  }

  document.addEventListener("DOMContentLoaded", () => {
    const S = window.SITE || { checkout: {} };
    applyLang(document.documentElement.lang);
    const sel = document.getElementById("lang");
    if (sel) sel.addEventListener("change", () => applyLang(sel.value));

    // Buy buttons: a link when configured, otherwise the "checkout is being set up" note.
    // Vietnamese visitors also get a QR button and VND prices once pay-config.js has the order server.
    const pay = window.PAY || {};
    const root = document.querySelector("link[rel=stylesheet]").getAttribute("href").replace("assets/style.css", "");
    document.querySelectorAll("[data-buy]").forEach((box) => {
      const url = (S.checkout || {})[box.dataset.buy];
      const card = box.querySelector(".btn");
      const soon = box.querySelector(".soon");
      card.hidden = !url;
      soon.hidden = !!url;
      if (url) card.href = url;
      if (!pay.api) return;
      soon.dataset.l = "en";
      const qr = document.createElement("a");
      qr.className = "btn";
      qr.dataset.l = "vi";
      qr.href = `${root}pay.html?p=${box.dataset.product}`;
      qr.textContent = "Mua bằng mã QR";
      card.before(qr);
      if (!url) return;
      card.dataset.l = "en";
      const other = document.createElement("a");
      other.className = "other";
      other.dataset.l = "vi";
      other.href = url;
      other.textContent = "Trả bằng thẻ quốc tế";
      card.after(other);
    });
    if (pay.api) {
      document.querySelectorAll("[data-vn]").forEach((el) => (el.hidden = false));
      document.querySelectorAll("[data-usd]").forEach((el) => (el.dataset.l = "en"));
      document.querySelectorAll("[data-vnd]").forEach((el) => {
        const usd = el.textContent;
        el.textContent = "";
        for (const [l, text] of [["en", usd], ["vi", pay.prices[el.dataset.vnd].toLocaleString("vi-VN") + " đ"]]) {
          const span = document.createElement("span");
          span.dataset.l = l;
          span.textContent = text;
          el.append(span);
        }
      });
    }

    // Download links: open a picker with direct installer downloads.
    document.querySelectorAll("[data-download]").forEach((a) => {
      a.href = S.downloads;
      a.addEventListener("click", (e) => {
        if (e.ctrlKey || e.metaKey || e.shiftKey) return;
        e.preventDefault();
        openDownloads(S);
      });
    });

    // Contact: support email (or the general one for data-inbox="general")
    // when set, otherwise GitHub issues.
    document.querySelectorAll("[data-contact]").forEach((el) => {
      const email = (el.dataset.inbox === "general" && S.contact_email) || S.support_email;
      if (email) {
        el.href = "mailto:" + email;
        if (el.dataset.contact === "text") el.textContent = email;
      } else {
        el.href = S.issues;
        if (el.dataset.contact === "text") el.textContent = S.issues.replace("https://", "");
      }
    });

    // Support phone (contact page).
    if (S.support_phone) {
      document.querySelectorAll("[data-phone]").forEach((el) => (el.hidden = false));
      document.querySelectorAll("[data-phone-link]").forEach((a) => {
        a.textContent = S.support_phone;
        a.href = "tel:" + S.support_phone.replace(/\s/g, "");
      });
    }

    // Pricing toggle: lifetime / yearly.
    document.querySelectorAll(".toggle button").forEach((b) =>
      b.addEventListener("click", () => {
        document.querySelectorAll(".toggle button").forEach((x) => x.classList.toggle("on", x === b));
        document.querySelectorAll("[data-billing]").forEach((p) => (p.hidden = p.dataset.billing !== b.dataset.show));
      }),
    );

    const y = document.getElementById("year");
    if (y) y.textContent = new Date().getFullYear();
  });
})();
