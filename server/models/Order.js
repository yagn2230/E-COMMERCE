const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
  requestId: { type: String, unique: true, sparse: true },
  products: [
    {
      product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
      quantity: { type: Number, required: true },
      price: { type: Number, required: true },
    },
  ],
  shippingAddress: {
    fullName: String,
    address: String,
    city: String,
    state: String,
    postalCode: String,
    country: String,
  },
  totalAmount: { type: Number, required: true },
  subtotal: { type: Number, default: 0 },
  discount: { type: Number, default: 0 },
  shippingFee: { type: Number, default: 0 },
  discountCode: { type: String, default: null },
  paymentMethod: { type: String, default: "Cash on Delivery" },
  paymentStatus: {
    type: String,
    enum: ['Pending', 'Paid', 'Refund Pending', 'Cash on Delivery', 'Refunded'],
    default: 'Pending'
  },
  deliveryStatus: {
    type: String,
    enum: ["Processing", "Shipped", "Delivered", "Cancelled"],
    default: "Processing"
  },
  cancelReason: { type: String },
  deliveryDate: { type: Date },
}, { timestamps: true });

const Order = mongoose.model("Order", orderSchema);
module.exports = Order;
