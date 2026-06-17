import qs from "qs";
import crypto from "crypto";
import Order from "../../models/admin-comic/order.model.js";

export const createPayment = (req, res) => {
  try {
    const { amount, orderId } = req.body;

    const tmnCode = process.env.VNP_TMNCODE;
    const secretKey = process.env.VNP_HASH_SECRET;
    const vnpUrl = process.env.VNP_URL;
    const returnUrl = process.env.VNP_RETURN_URL;

    const date = new Date();
    const pad = (n) => (n < 10 ? "0" + n : n);

    const createDate =
      date.getFullYear() +
      pad(date.getMonth() + 1) +
      pad(date.getDate()) +
      pad(date.getHours()) +
      pad(date.getMinutes()) +
      pad(date.getSeconds());

    // ✅ FIX IP (tránh IPv6)
    let ipAddr =
      req.headers["x-forwarded-for"] ||
      req.socket.remoteAddress ||
      req.connection?.remoteAddress ||
      "127.0.0.1";

    if (ipAddr === "::1") {
      ipAddr = "127.0.0.1";
    }

    let vnp_Params = {
      vnp_Version: "2.1.0",
      vnp_Command: "pay",
      vnp_TmnCode: tmnCode,
      vnp_Amount: Number(amount) * 100, // ✅ đảm bảo number
      vnp_CurrCode: "VND",
      vnp_TxnRef: orderId,
      vnp_OrderInfo: `Thanh_toan_don_hang_${orderId}`, // ✅ không dấu cách
      vnp_OrderType: "other",
      vnp_Locale: "vn",
      vnp_ReturnUrl: returnUrl,
      vnp_IpAddr: ipAddr,
      vnp_CreateDate: createDate,
    };

    // ✅ SORT PARAMS
    vnp_Params = sortObject(vnp_Params);
    console.log("==== VNP PARAMS ====");
    console.log(vnp_Params);

    // ✅ SIGN DATA (QUAN TRỌNG NHẤT - KHÔNG encode)
    const signData = qs.stringify(vnp_Params, { encode: false });
    console.log("==== SIGN DATA ====");
    console.log(signData);

    const hmac = crypto.createHmac("sha512", secretKey);
    const signed = hmac.update(Buffer.from(signData, "utf-8")).digest("hex");

    vnp_Params["vnp_SecureHash"] = signed;

    // ✅ CREATE URL (CÓ encode + RFC1738)
    const paymentUrl =
      vnpUrl + "?" + qs.stringify(vnp_Params, { encode: false });

    return res.json({
      success: true,
      paymentUrl,
    });
  } catch (error) {
    console.error(error);
    res.status(500).json({ error: "Create payment failed" });
  }
};

function sortObject(obj) {
  let sorted = {};
  let str = [];
  let key;
  for (key in obj) {
    if (obj.hasOwnProperty(key)) {
      str.push(encodeURIComponent(key));
    }
  }
  str.sort();
  for (key = 0; key < str.length; key++) {
    sorted[str[key]] = encodeURIComponent(obj[str[key]]).replace(/%20/g, "+");
  }
  return sorted;
}

// VnPay Return
export const vnpayReturn = async (req, res) => {
  try {
    let vnp_Params = { ...req.query };

    const secureHash = vnp_Params["vnp_SecureHash"];

    delete vnp_Params["vnp_SecureHash"];
    delete vnp_Params["vnp_SecureHashType"];

    vnp_Params = sortObject(vnp_Params);

    const secretKey = process.env.VNP_HASH_SECRET;

    const signData = qs.stringify(vnp_Params, { encode: false });

    const hmac = crypto.createHmac("sha512", secretKey);
    const signed = hmac.update(signData, "utf-8").digest("hex");

    if (secureHash !== signed) {
      return res.status(400).send("Chữ ký không hợp lệ!");
    }

    const orderId = vnp_Params["vnp_TxnRef"];
    if (orderId) {
      const order = await Order.findById(orderId);
      if (order) {
        order.paymentMethod = "vnpay";
        // Giữ trạng thái chờ duyệt giống COD, chỉ cập nhật phương thức thanh toán.
        await order.save();
      } else {
        console.warn("VNPAY return: order not found", orderId);
      }
    }

    if (vnp_Params["vnp_ResponseCode"] === "00") {
      return res.redirect(`http://localhost:5173/order-success?id=${orderId}`);
    }

    return res.send("Thanh toán thất bại!");
  } catch (error) {
    console.error("Lỗi Return URL:", error);
    res.status(500).send("Lỗi server");
  }
};
