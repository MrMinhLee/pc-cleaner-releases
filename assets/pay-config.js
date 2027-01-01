// Bán trong nước bằng mã QR, dùng chung cho PC Cleaner và PDF Compressor Pro.
// `api` là địa chỉ máy chủ đơn hàng (server/pay-vn trong repo pc-cleaner), không có dấu / ở cuối.
// Để trống thì website không hiện nút mua bằng QR và giá VND.
window.PAY = {
  api: "https://digibox-pay.quangminh-gs.workers.dev",
  // Chỉ để hiển thị. Giá thật nằm ở PRODUCTS trong server/pay-vn/worker.js, đổi giá thì sửa cả hai nơi.
  prices: {
    pcc_lifetime_1: 199000,
    pcc_lifetime_3: 549000,
    pcc_yearly_1: 99000,
    pcc_yearly_3: 199000,
    pdf_lifetime_1: 249000,
  },
};
