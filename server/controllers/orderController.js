
// 1️⃣ Place Order
const Order = require("../models/Order");
const Product = require("../models/productModel");
const Coupon = require("../models/Coupon");
const mongoose = require('mongoose');

const PAYMENT_STATUS = {
  PENDING: "Pending",
  REFUND_PENDING: "Refund Pending",
};

const DELIVERY_STATUS = {
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  CANCELLED: "Cancelled",
};

const FREE_SHIPPING_THRESHOLD = 5000;
const roundMoney = amount => Math.round((amount + Number.EPSILON) * 100) / 100;

exports.placeOrder = async (req, res) => {
  const decrementedStock = [];
  try {
    const { products, shippingAddress, paymentMethod = "Cash on Delivery", discountCode } = req.body || {};
    const bodyRequestId = req.body?.requestId;
    const headerRequestId = req.get?.("Idempotency-Key") || req.headers?.["idempotency-key"];
    const isValidRequestId = value => (
      typeof value === "string" && value.trim().length >= 8 && value.length <= 128
    );
    const requestId = isValidRequestId(bodyRequestId) ? bodyRequestId : headerRequestId;

    if (!req.user) {
      return res.status(401).json({ message: "User not authenticated" });
    }

    if (!isValidRequestId(requestId)) {
      return res.status(400).json({ message: "A valid order request ID is required." });
    }

    const existingOrder = await Order.findOne({ user: req.user._id, requestId: requestId.trim() });
    if (existingOrder) {
      return res.status(200).json({ success: true, order: existingOrder });
    }

    if (!Array.isArray(products) || products.length === 0) {
      return res.status(400).json({ message: "Cart is empty." });
    }

    if (paymentMethod !== "Cash on Delivery") {
      return res.status(501).json({ message: "Online payments are not available yet. Please choose Cash on Delivery." });
    }

    if (!shippingAddress || typeof shippingAddress !== "object") {
      return res.status(400).json({ message: "A valid shipping address is required." });
    }

    const fullName = shippingAddress.fullName ||
      [shippingAddress.firstName, shippingAddress.lastName].filter(Boolean).join(" ").trim();
    const requiredAddressFields = [fullName, shippingAddress.address, shippingAddress.city,
      shippingAddress.state, shippingAddress.postalCode, shippingAddress.country];
    if (requiredAddressFields.some(value => typeof value !== "string" || !value.trim())) {
      return res.status(400).json({ message: "Complete shipping address details are required." });
    }

    const requestedQuantities = new Map();
    for (const item of products) {
      if (!item || typeof item.productId !== "string" || !Number.isInteger(item.quantity) || item.quantity < 1) {
        return res.status(400).json({ message: "Each order item needs a valid product and positive whole-number quantity." });
      }

      requestedQuantities.set(item.productId, (requestedQuantities.get(item.productId) || 0) + item.quantity);
    }

    const productsById = new Map();
    const orderItems = [];
    let subtotal = 0;

    for (const [productId, quantity] of requestedQuantities) {
      const product = mongoose.Types.ObjectId.isValid(productId)
        ? await Product.findById(productId)
        : await Product.findOne({ slug: productId });

      if (!product || product.isActive === false) {
        return res.status(404).json({ message: `Product not found: ${productId}` });
      }

      if (product.stock < quantity) {
        return res.status(400).json({ message: `Insufficient stock for ${product.title}` });
      }

      const price = Number(product.price?.amount);
      if (!Number.isFinite(price) || price < 0) {
        return res.status(400).json({ message: `Product ${product.title} has an invalid price.` });
      }

      productsById.set(product._id.toString(), { product, quantity });
      orderItems.push({
        product: product._id,
        quantity,
        price,
      });
      subtotal += price * quantity;
    }
    subtotal = roundMoney(subtotal);

    let discount = 0;
    if (discountCode) {
      if (typeof discountCode !== "string" || !discountCode.trim()) {
        return res.status(400).json({ message: "Invalid coupon code." });
      }
      const coupon = await Coupon.findOne({
        code: discountCode.toUpperCase(),
        active: true,
        expiryDate: { $gte: new Date() },
      });

      if (!coupon) {
        return res.status(400).json({ message: 'Invalid or expired coupon.' });
      }
      if (subtotal < (coupon.minPurchase || 0)) {
        return res.status(400).json({ message: `Minimum purchase should be ₹${coupon.minPurchase}` });
      }

      discount = coupon.discountType === 'percentage'
        ? (coupon.discountValue / 100) * subtotal
        : coupon.discountValue;
      if (coupon.maxDiscount) discount = Math.min(discount, coupon.maxDiscount);
      discount = Math.min(discount, subtotal);
    }
    discount = roundMoney(discount);

    const shippingFee = subtotal > FREE_SHIPPING_THRESHOLD ? 0 : 50;
    const finalTotal = roundMoney(subtotal - discount + shippingFee);

    for (const { product, quantity } of productsById.values()) {
      const result = await Product.updateOne(
        { _id: product._id, stock: { $gte: quantity }, isActive: { $ne: false } },
        { $inc: { stock: -quantity } }
      );
      if ((result.matchedCount ?? result.n) === 0) {
        throw new Error(`Stock changed while placing order for ${product.title}. Please try again.`);
      }
      decrementedStock.push({ productId: product._id, quantity });
    }

    const order = await Order.create({
      user: req.user._id,
      requestId: requestId.trim(),
      products: orderItems,
      shippingAddress: {
        fullName,
        address: shippingAddress.address.trim(),
        city: shippingAddress.city.trim(),
        state: shippingAddress.state.trim(),
        postalCode: shippingAddress.postalCode.trim(),
        country: shippingAddress.country.trim(),
      },
      subtotal,
      discount,
      shippingFee,
      discountCode: discountCode ? discountCode.trim().toUpperCase() : null,
      totalAmount: finalTotal,
      paymentMethod,
      paymentStatus: PAYMENT_STATUS.PENDING,
    });

    res.status(201).json({ success: true, order });

  } catch (err) {
    for (const item of decrementedStock) {
      try {
        const result = await Product.updateOne(
          { _id: item.productId },
          { $inc: { stock: item.quantity } }
        );
        if ((result.matchedCount ?? result.n) === 0) {
          throw new Error(`Product ${item.productId} was not found during stock rollback.`);
        }
      } catch (rollbackError) {
        console.error("Failed to restore product stock after order failure:", rollbackError);
      }
    }
    if (err.code === 11000) {
      try {
        const existingOrder = await Order.findOne({ user: req.user._id, requestId: requestId.trim() });
        if (existingOrder) {
          return res.status(200).json({ success: true, order: existingOrder });
        }
        return res.status(409).json({ message: "This order request ID is already in use." });
      } catch (lookupError) {
        console.error("Failed to find an existing order after a duplicate request:", lookupError);
        return res.status(500).json({ message: "Unable to verify this order request. Please try again." });
      }
    }
    if (err.message.startsWith("Stock changed")) {
      try {
        const existingOrder = await Order.findOne({ user: req.user._id, requestId: requestId.trim() });
        if (existingOrder) {
          return res.status(200).json({ success: true, order: existingOrder });
        }
      } catch (lookupError) {
        console.error("Failed to verify order after a stock conflict:", lookupError);
        return res.status(500).json({ message: "Unable to verify this order request. Please try again." });
      }
      return res.status(409).json({ message: `${err.message} Please review your order and retry.` });
    }
    console.error("Order creation failed:", err);
    res.status(500).json({ message: "Unable to place order. Please try again." });
  }
};




// 2️⃣ Get User Orders
exports.getUserOrders = async (req, res) => {
  try {
    const orders = await Order.find({ user: req.user._id })
      .populate("products.product")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Error fetching user orders:", error);
    res.status(500).json({ error: error.message });
  }
};

// 3️⃣ Cancel Order
exports.cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { cancelReason } = req.body;

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: "Order not found" });

    if (order.user.toString() !== req.user._id.toString()) {
      return res.status(403).json({ error: "Unauthorized" });
    }

    if (order.deliveryStatus !== DELIVERY_STATUS.PROCESSING) {
      return res
        .status(400)
        .json({ error: "Only processing orders can be cancelled." });
    }

    order.deliveryStatus = DELIVERY_STATUS.CANCELLED;
    if (order.paymentStatus === "Paid") {
      order.paymentStatus = PAYMENT_STATUS.REFUND_PENDING;
    }
    order.cancelReason = typeof cancelReason === "string" && cancelReason.trim()
      ? cancelReason.trim()
      : "No reason provided";

    await order.save();

    res.status(200).json({ success: true, message: "Order cancelled.", order });
  } catch (error) {
    console.error("Error cancelling order:", error);
    res.status(500).json({ error: error.message });
  }
};

// 4️⃣ Get All Orders (Admin)
exports.getAllOrders = async (req, res) => {
  try {
    const orders = await Order.find()
      .populate("user", "name email")
      .populate("products.product")
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, orders });
  } catch (error) {
    console.error("Error fetching all orders:", error);
    res.status(500).json({ error: error.message });
  }
};

// 5️⃣ Update Order Status (Admin)
exports.updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { deliveryStatus } = req.body;
    const validStatuses = Object.values(DELIVERY_STATUS);
    if (!validStatuses.includes(deliveryStatus)) {
      return res.status(400).json({ error: "Invalid delivery status." });
    }

    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ error: "Order not found" });

    order.deliveryStatus = deliveryStatus;

    if (deliveryStatus === DELIVERY_STATUS.DELIVERED) {
      order.deliveryDate = new Date();
    } else {
      order.deliveryDate = undefined;
    }

    await order.save();
    res.status(200).json({ success: true, message: "Order status updated", order });
  } catch (error) {
    console.error("Error updating order status:", error);
    res.status(500).json({ error: error.message });
  }
};

// 6️⃣ Validate Coupon
exports.validateCoupon = async (req, res) => {
  try {
    const { code, totalAmount } = req.body;
    console.log("Incoming apply-coupon body:", req.body);
    console.log("Received:", { code, totalAmount });

    if (!code || totalAmount == null) {
      console.log("Missing code or totalAmount");
      return res.status(400).json({ error: 'Code and total amount are required.' });
    }

    const coupon = await Coupon.findOne({ code: code.toUpperCase(), active: true });
    console.log("Found coupon:", coupon);

    if (!coupon) {
      return res.status(404).json({ error: 'Invalid coupon code' });
    }

    if (new Date(coupon.expiryDate) < new Date()) {
      return res.status(400).json({ error: 'Coupon expired' });
    }

    if (totalAmount < coupon.minPurchase) {
      return res.status(400).json({ error: `Minimum purchase should be ₹${coupon.minPurchase}` });
    }

    let discount = 0;

    if (coupon.discountType === 'percentage') {
      discount = (coupon.discountValue / 100) * totalAmount;
      if (coupon.maxDiscount && discount > coupon.maxDiscount) {
        discount = coupon.maxDiscount;
      }
    } else {
      discount = coupon.discountValue;
    }

    const finalTotal = totalAmount - discount;
    console.log("Discount applied:", { discount, finalTotal });

    res.json({ success: true, discount, finalTotal, coupon: { code: coupon.code } });
  } catch (err) {
    console.error('Coupon validation failed:', err);
    res.status(500).json({ error: 'Server error while applying coupon' });
  }
};



