const mongoose = require("mongoose");

const orderItemSchema = new mongoose.Schema(
  {
    product: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
    name: { type: String, required: true },
    price: { type: Number, required: true, min: 0 },
    quantity: { type: Number, required: true, min: 1, max: 99 },
    image: { type: String, default: "" },
  },
  { _id: false }
);

const orderSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    items: {
      type: [orderItemSchema],
      validate: {
        validator: (items) => Array.isArray(items) && items.length > 0,
        message: "An order needs at least one book",
      },
    },
    total: { type: Number, required: true, min: 0 },
    status: {
      type: String,
      enum: { values: ["placed", "shipped", "delivered", "cancelled"], message: "Status is not supported" },
      default: "placed",
    },
    shipping: {
      fullName: { type: String, required: [true, "Full name is required"], trim: true },
      phone: { type: String, required: [true, "Phone number is required"], trim: true },
      address: { type: String, required: [true, "Address is required"], trim: true },
      notes: { type: String, trim: true, default: "" },
    },
  },
  { timestamps: true, versionKey: false }
);

module.exports = mongoose.models.Order || mongoose.model("Order", orderSchema);
