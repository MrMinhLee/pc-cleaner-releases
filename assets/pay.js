// Trang thanh toán bằng mã QR (pay.html).
//   pay.html?p=<mã gói>   nhập email, tạo đơn
//   pay.html?find         nhập email và mã đơn để mở lại đơn cũ
//   pay.html#<mã đơn bí mật>   xem mã QR, chờ tiền về, nhận key. Phần sau dấu # không gửi tới máy chủ web.
(function () {
  const PAY = window.PAY || {};
  const $ = (id) => document.getElementById(id);
  const vnd = (n) => n.toLocaleString("vi-VN") + " đ";
  const LAST = "digibox-order";
  const POLL = 4000;
  const TOKEN = /^#([0-9A-Z]{32})$/;
  let timer;
  let shownQr;

  const last = (v) => {
    // Trình duyệt có thể chặn lưu trữ, trang vẫn phải chạy.
    try { return v ? localStorage.setItem(LAST, v) : localStorage.getItem(LAST); } catch (e) { return null; }
  };

  async function api(path, body) {
    const r = await fetch(PAY.api + path, body && {
      method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body),
    });
    const data = await r.json();
    if (!r.ok) throw Object.assign(new Error(data.error), { status: r.status });
    return data;
  }

  function show(section, title, message, state) {
    for (const id of ["form", "find", "order", "done"]) $(id).hidden = id !== section;
    $("lost").hidden = section === "find" || section === "done";
    $("title").textContent = title;
    $("message").textContent = message;
    $("message").className = state || "";
  }

  function drawQr(text) {
    if (text === shownQr) return;
    shownQr = text;
    const qr = window.qrcode(0, "M");
    qr.addData(text);
    qr.make();
    $("qr").innerHTML = qr.createSvgTag({ scalable: true, margin: 0, title: "Mã QR chuyển khoản" });
  }

  function render(o) {
    $("help-code").textContent = `, ghi kèm mã đơn ${o.code}.`;
    if (o.status === "paid") {
      show("done", o.amount ? "Đã nhận được tiền" : "Key của anh chị đã sẵn sàng", "Cảm ơn anh chị. Đây là key bản quyền:", "ok");
      const pdf = o.product.startsWith("pdf");
      $("d-name").textContent = o.product_name;
      if (o.mail) $("d-mail").textContent = `Key cũng được gửi tới ${o.email}. Nếu chưa thấy, anh chị xem cả hộp thư rác.`;
      $("d-code").textContent = o.code;
      $("d-key").textContent = o.license_key;
      $("d-how").textContent = pdf
        ? "Mở PDF Compressor Pro, vào cửa sổ bản quyền, dán key rồi bấm kích hoạt."
        : "Mở PC Cleaner, vào trang Bản Pro, dán key rồi bấm kích hoạt.";
      $("d-expires").hidden = !o.expires_at;
      if (o.expires_at) {
        $("d-expires").textContent = `Dùng đến ngày ${new Date(o.expires_at * 1000).toLocaleDateString("vi-VN")}, không tự gia hạn.`;
      }
      return true;
    }
    if (o.status !== "pending") {
      show("", "Đơn đã hoàn tiền", "Key của đơn này không còn hiệu lực.");
      return true;
    }
    if (o.received > 0 && o.discount_expired) {
      show("order", "Giá giảm đã hết hạn", `Đã nhận ${vnd(o.received)} sau khi hết hạn giữ giá, nên còn thiếu ${vnd(o.due)}. Anh chị quét mã để chuyển nốt, hoặc nhắn chúng tôi để được hoàn tiền.`, "warn");
    } else if (o.received > 0) {
      show("order", "Còn thiếu một phần", `Đã nhận ${vnd(o.received)}, còn thiếu ${vnd(o.due)}. Quét lại mã này để chuyển nốt.`, "warn");
    } else if (o.discount_expired) {
      show("order", "Giá giảm đã hết hạn", "Đơn này quá 24 giờ chưa thanh toán nên trở về giá gốc. Nếu còn mã giảm giá, anh chị đặt đơn mới nhé.", "warn");
    } else {
      show("order", "Quét mã để thanh toán", "Đang chờ tiền về. Key sẽ tự hiện ở đây, thường sau vài giây.", "wait");
    }
    drawQr(o.qr);
    $("o-name").textContent = o.product_name;
    $("o-cut-row").hidden = !o.discount;
    if (o.discount) $("o-cut").textContent = `${o.discount.code}, giảm ${o.discount.percent}% từ ${vnd(o.discount.full_amount)}`;
    $("o-until").hidden = !o.discount_until;
    if (o.discount_until) {
      const end = new Date(o.discount_until * 1000);
      const until = `${end.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })} ngày ${end.getDate()}/${end.getMonth() + 1}`;
      $("o-until").textContent = `Giá giảm được giữ đến ${until}. Sau đó đơn trở về giá gốc.`;
    }
    $("o-amount").textContent = vnd(o.due);
    $("o-memo").textContent = o.memo;
    $("o-bank").textContent = o.bank.name;
    $("o-account").textContent = o.bank.account;
    $("o-owner").textContent = o.bank.owner;
    return false;
  }

  async function watch(token) {
    clearTimeout(timer);
    let finished = false;
    if (!document.hidden || !shownQr) {
      try {
        finished = render(await api(`/v1/orders/${token}`));
      } catch (e) {
        if (e.status === 404) return show("", "Không tìm thấy đơn", "Đường link không đúng, hoặc đơn chưa thanh toán đã quá 30 ngày.");
        $("message").textContent = "Mất kết nối, đang thử lại…";
      }
    }
    if (!finished) timer = setTimeout(() => watch(token), POLL);
  }

  function startFind() {
    show("find", "Tìm lại key", "Nhập thông tin của đơn đã mua bằng mã QR.");
    $("find").onsubmit = async (e) => {
      e.preventDefault();
      const button = e.target.querySelector("button");
      button.disabled = true;
      try {
        const { token } = await api("/v1/orders/find", { email: $("find-email").value, code: $("find-code").value });
        last(token);
        history.replaceState(null, "", `pay.html#${token}`);
        watch(token);
      } catch (err) {
        $("message").textContent = err.message === "order_not_found"
          ? "Không tìm thấy đơn. Anh chị kiểm tra lại email và mã đơn nhé."
          : "Chưa tìm được lúc này. Anh chị thử lại sau ít phút nhé.";
        $("message").className = "warn";
      }
      button.disabled = false;
    };
  }

  const ORDER_ERRORS = {
    bad_email: "Email chưa đúng, anh chị kiểm tra lại nhé.",
    bad_discount: "Mã giảm giá không đúng, anh chị kiểm tra lại hoặc để trống nhé.",
    discount_expired: "Mã giảm giá đã hết hạn.",
    discount_used_up: "Mã giảm giá đã hết lượt, hoặc đang được giữ cho đơn khác. Anh chị thử lại sau nhé.",
  };

  async function start() {
    clearTimeout(timer);
    if (!PAY.api) return show("", "Thanh toán bằng mã QR", "Cách thanh toán này chưa mở.");
    const token = TOKEN.exec(location.hash)?.[1];
    if (token) return watch(token);

    const query = new URLSearchParams(location.search);
    if (query.has("find")) return startFind();
    const product = query.get("p");
    if (!product) {
      const old = last();
      if (old && TOKEN.test("#" + old)) return location.replace("#" + old);
      return show("", "Chưa có đơn hàng", "Anh chị chọn gói ở trang sản phẩm trước nhé.");
    }
    let info;
    try {
      info = (await api("/v1/products"))[product];
    } catch (e) {
      return show("", "Chưa kết nối được", "Anh chị tải lại trang sau ít phút nhé.");
    }
    if (!info) return show("", "Không có gói này", "Anh chị chọn lại gói ở trang sản phẩm nhé.");
    $("f-name").textContent = info.name;
    $("f-price").textContent = vnd(info.amount);
    if (info.mail) $("f-mail").textContent = "Key sẽ được gửi tới email này, anh chị kiểm tra kỹ nhé.";
    $("discount-box").hidden = !info.discount;
    if (product.startsWith("pdf")) {
      $("terms").href = "pdf/legal.html#terms";
      $("refund").href = "pdf/legal.html#refund";
    }
    show("form", "Thanh toán bằng mã QR", "Quét bằng ứng dụng ngân hàng hoặc ví MoMo.");
    $("form").onsubmit = async (e) => {
      e.preventDefault();
      const button = e.target.querySelector("button");
      button.disabled = true;
      try {
        const o = await api("/v1/orders", { product, email: $("email").value, discount: $("discount").value.trim() });
        last(o.token);
        // Đổi địa chỉ để tải lại trang vẫn thấy đơn này, không tạo đơn mới.
        history.replaceState(null, "", `pay.html#${o.token}`);
        watch(o.token);
      } catch (err) {
        $("message").textContent = ORDER_ERRORS[err.message] || "Chưa tạo được đơn. Anh chị thử lại nhé.";
        $("message").className = "warn";
      }
      button.disabled = false;
    };
  }

  document.querySelectorAll("[data-copy]").forEach((b) => {
    b.addEventListener("click", async () => {
      const label = b.textContent;
      let text = $(b.dataset.copy).textContent;
      if (b.dataset.copy === "o-amount") text = text.replace(/\D/g, "");
      try {
        await navigator.clipboard.writeText(text);
        b.textContent = "Đã chép";
        setTimeout(() => (b.textContent = label), 1500);
      } catch (e) {
        getSelection().selectAllChildren($(b.dataset.copy));
      }
    });
  });
  window.addEventListener("hashchange", start);
  start();
})();
