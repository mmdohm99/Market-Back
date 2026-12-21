const mongoose = require("mongoose");

const OrderSchema = new mongoose.Schema(
  {
    userId: { type: String, default: null },
    cartId: String,
    cartItems: [
      {
        _id: false,
        productId: String,
        title: String,
        image: String,
        price: Number,
        quantity: Number,
      },
    ],
    addressInfo: {
      addressId: String,
      name: String,
      email: String,
      address: String,
      apartment: String,
      country: String,
      city: String,
      pincode: String,
      phone: String,
      secondaryPhone: String,
      notes: String,
      marketingOptIn: Boolean,
    },
    // Values from constants/order.js. Older documents may still say "Pending".
    orderStatus: { type: String, default: "pending" },
    paymentMethod: String,
    paymentStatus: String,
    subtotal: Number,
    discount: { type: Number, default: 0 },
    couponCode: String,
    totalAmount: Number,
    orderDate: { type: Date, default: Date.now },
    orderUpdateDate: Date,
    paymentId: String,
    payerId: String,
  },
  { timestamps: true },
);

OrderSchema.index({ userId: 1, orderDate: -1 });
OrderSchema.index({ orderStatus: 1, orderDate: -1 });
OrderSchema.index({ orderDate: -1 });
OrderSchema.index({ "addressInfo.phone": 1 });

module.exports = mongoose.model("Order", OrderSchema);
