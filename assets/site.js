// Language switch (English default) and store wiring from config.js.
(function () {
  const KEY = "pcc-lang";
  const saved = localStorage.getItem(KEY);
  const lang = saved || ((navigator.language || "").toLowerCase().startsWith("vi") ? "vi" : "en");
  document.documentElement.lang = lang;

  function applyLang(l) {
    document.documentElement.lang = l;
    localStorage.setItem(KEY, l);
    document.querySelectorAll("img[data-src-en]").forEach((img) => {
      img.src = img.dataset["src" + (l === "vi" ? "Vi" : "En")];
    });
    const sel = document.getElementById("lang");
    if (sel) sel.value = l;
    const t = document.querySelector("title[data-en]");
    if (t) document.title = t.dataset[l];
  }

  document.addEventListener("DOMContentLoaded", () => {
    const S = window.SITE || { checkout: {} };
    applyLang(document.documentElement.lang);
    const sel = document.getElementById("lang");
    if (sel) sel.addEventListener("change", () => applyLang(sel.value));

    // Buy buttons: a link when configured, otherwise "Coming soon".
    document.querySelectorAll("[data-buy]").forEach((box) => {
      const url = (S.checkout || {})[box.dataset.buy];
      box.querySelector(".btn").hidden = !url;
      box.querySelector(".soon").hidden = !!url;
      if (url) box.querySelector(".btn").href = url;
    });

    // Download links.
    document.querySelectorAll("[data-download]").forEach((a) => (a.href = S.downloads));

    // Contact: support email when set, otherwise GitHub issues.
    document.querySelectorAll("[data-contact]").forEach((el) => {
      if (S.support_email) {
        el.href = "mailto:" + S.support_email;
        if (el.dataset.contact === "text") el.textContent = S.support_email;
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
