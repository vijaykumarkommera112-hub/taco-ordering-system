import mongoose from "mongoose";

const orderSchema = new mongoose.Schema(
  {
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product", required: true },
        name: { type: String, required: true },
        price: { type: Number, required: true },
        qty: { type: Number, default: 1 }
      }
    ],
    subtotal: { type: Number, default: 0 },
    customer: {
      name: { type: String, default: "" },
      phone: { type: String, default: "" },
      address: { type: String, default: "" }
    },
    status: {
      type: String,
      default: "NEW" // NEW, PREPARING, READY, COMPLETED, CANCELLED
    }
  },
  { timestamps: true }
);

export default mongoose.model("Order", orderSchema);
