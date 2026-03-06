import express from "express";
import cors from "cors";
import dotenv from "dotenv";
import mongoose from "mongoose";
import Product from "./models/Product.js";
import Order from "./models/Order.js";

dotenv.config();

const app = express();
app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.send("✅ Taco server is running with MongoDB!");
});app.get("/api/orders/:id", async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});

app.get("/api/products", async (req, res) => {
  const products = await Product.find().sort({ createdAt: -1 });
  res.json(products);
});
// ✅ GET one order by id (client uses this for "My Order Status")
app.get("/api/orders/:id", async (req, res) => {
  const order = await Order.findById(req.params.id);
  if (!order) return res.status(404).json({ message: "Order not found" });
  res.json(order);
});

app.post("/api/products", async (req, res) => {
  const { name, price, category, description } = req.body || {};
  if (!name || price === undefined) {
    return res.status(400).json({ message: "name and price required" });
  }

  const newProduct = await Product.create({
    name,
    price: Number(price),
    category: category || "Tacos",
    description: description || ""
  });

  res.status(201).json(newProduct);
});
// ✅ UPDATE product (MongoDB)
app.put("/api/products/:id", async (req, res) => {
  const { name, price, category, description, imageUrl } = req.body || {};

  const updated = await Product.findByIdAndUpdate(
    req.params.id,
    {
      ...(name !== undefined ? { name } : {}),
      ...(price !== undefined ? { price: Number(price) } : {}),
      ...(category !== undefined ? { category } : {}),
      ...(description !== undefined ? { description } : {}),
      ...(imageUrl !== undefined ? { imageUrl } : {})
    },
    { new: true }
  );

  res.json(updated);
});

app.delete("/api/products/:id", async (req, res) => {
  await Product.findByIdAndDelete(req.params.id);
  res.json({ ok: true });
});
// ✅ CREATE order (client calls this)
app.post("/api/orders", async (req, res) => {
  const { items, customer } = req.body || {};

  if (!items || !Array.isArray(items) || items.length === 0) {
    return res.status(400).json({ message: "items required" });
  }

  const subtotal = items.reduce(
    (sum, it) => sum + Number(it.price) * Number(it.qty || 1),
    0
  );

  const order = await Order.create({
    items: items.map((it) => ({
      productId: it.productId,
      name: it.name,
      price: Number(it.price),
      qty: Number(it.qty || 1)
    })),
    subtotal,
    customer: customer || {},
    status: "NEW"
  });

  res.status(201).json(order);
});

// ✅ LIST all orders (admin can call this)
app.get("/api/orders", async (req, res) => {
  const orders = await Order.find().sort({ createdAt: -1 });
  res.json(orders);
});

// ✅ UPDATE order status (admin can call this)
app.put("/api/orders/:id/status", async (req, res) => {
  const { status } = req.body || {};
  if (!status) return res.status(400).json({ message: "status required" });

  const updated = await Order.findByIdAndUpdate(
    req.params.id,
    { status },
    { new: true }
  );

  if (!updated) return res.status(404).json({ message: "Order not found" });

  res.json(updated);
});
const PORT = process.env.PORT || 5000;

async function start() {
  await mongoose.connect(process.env.MONGO_URI);
  console.log("✅ MongoDB connected");
  app.listen(PORT, () => console.log(`✅ Server running: http://localhost:${PORT}`));
}

start().catch((err) => {
  console.error("❌ Server failed:", err.message);
  process.exit(1);
});
