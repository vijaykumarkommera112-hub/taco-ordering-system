import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = "http://localhost:5050";

export default function App() {
  const [tab, setTab] = useState("products"); // "products" | "orders"
  const [msg, setMsg] = useState("");

  // PRODUCTS
  const [products, setProducts] = useState([]);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState({
    name: "",
    price: "",
    category: "Tacos",
    description: "",
    imageUrl: "",
  });

  // ORDERS
  const [orders, setOrders] = useState([]);

  async function loadProducts() {
    const res = await axios.get(`${API}/api/products`);
    setProducts(res.data);
  }

  async function loadOrders() {
    const res = await axios.get(`${API}/api/orders`);
    setOrders(res.data);
  }

  useEffect(() => {
    loadProducts();
    loadOrders();
  }, []);

  function resetForm() {
    setEditingId(null);
    setForm({ name: "", price: "", category: "Tacos", description: "", imageUrl: "" });
  }

  async function addProduct() {
    setMsg("");
    if (!form.name.trim()) return setMsg("❌ Enter name");
    if (form.price === "" || isNaN(Number(form.price))) return setMsg("❌ Enter valid price");

    await axios.post(`${API}/api/products`, {
      name: form.name.trim(),
      price: Number(form.price),
      category: (form.category || "Tacos").trim(),
      description: (form.description || "").trim(),
      imageUrl: (form.imageUrl || "").trim(),
    });

    setMsg("✅ Product added");
    resetForm();
    loadProducts();
  }

  function startEdit(p) {
    setMsg("");
    setEditingId(p._id);
    setForm({
      name: p.name || "",
      price: p.price ?? "",
      category: p.category || "Tacos",
      description: p.description || "",
      imageUrl: p.imageUrl || "",
    });
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function updateProduct() {
    setMsg("");
    if (!editingId) return;
    if (!form.name.trim()) return setMsg("❌ Enter name");
    if (form.price === "" || isNaN(Number(form.price))) return setMsg("❌ Enter valid price");

    await axios.put(`${API}/api/products/${editingId}`, {
      name: form.name.trim(),
      price: Number(form.price),
      category: (form.category || "Tacos").trim(),
      description: (form.description || "").trim(),
      imageUrl: (form.imageUrl || "").trim(),
    });

    setMsg("✅ Product updated");
    resetForm();
    loadProducts();
  }

  async function removeProduct(id) {
    setMsg("");
    await axios.delete(`${API}/api/products/${id}`);
    setMsg("✅ Product deleted");
    loadProducts();
  }

  const orderStatusOptions = useMemo(
    () => ["NEW", "PREPARING", "READY", "COMPLETED", "CANCELLED"],
    []
  );

  async function changeOrderStatus(orderId, status) {
    setMsg("");
    await axios.put(`${API}/api/orders/${orderId}/status`, { status });
    setMsg(`✅ Order status updated to ${status}`);
    loadOrders();
  }

  return (
    <div style={{ padding: 20, fontFamily: "Arial", maxWidth: 1100, margin: "0 auto" }}>
      <h1 style={{ marginBottom: 8 }}>🛠️ Taco Admin</h1>

      {/* Tabs */}
      <div style={{ display: "flex", gap: 10, marginBottom: 14 }}>
        <button
          onClick={() => setTab("products")}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #ccc",
            background: tab === "products" ? "#eee" : "white",
          }}
        >
          Products
        </button>

        <button
          onClick={() => {
            setTab("orders");
            loadOrders();
          }}
          style={{
            padding: "10px 14px",
            borderRadius: 10,
            border: "1px solid #ccc",
            background: tab === "orders" ? "#eee" : "white",
          }}
        >
          Orders
        </button>

        <button
          onClick={() => {
            setMsg("");
            loadProducts();
            loadOrders();
            setMsg("✅ Refreshed");
          }}
          style={{ padding: "10px 14px", borderRadius: 10, border: "1px solid #ccc" }}
        >
          Refresh
        </button>
      </div>

      {msg && (
        <div style={{ border: "1px solid #ccc", padding: 10, borderRadius: 10, marginBottom: 12 }}>
          {msg}
        </div>
      )}

      {/* PRODUCTS TAB */}
      {tab === "products" && (
        <>
          <div
            style={{
              border: "1px solid #ccc",
              padding: 12,
              borderRadius: 12,
              marginBottom: 15,
              maxWidth: 560,
            }}
          >
            <h3 style={{ marginTop: 0 }}>{editingId ? "Edit Taco" : "Add New Taco"}</h3>

            <input
              placeholder="Name"
              value={form.name}
              onChange={(e) => setForm({ ...form, name: e.target.value })}
              style={{ display: "block", marginBottom: 8, padding: 10, width: "100%" }}
            />

            <input
              placeholder="Price (example 4.99)"
              value={form.price}
              onChange={(e) => setForm({ ...form, price: e.target.value })}
              style={{ display: "block", marginBottom: 8, padding: 10, width: "100%" }}
            />

            <input
              placeholder="Category (Tacos, Burritos, Drinks...)"
              value={form.category}
              onChange={(e) => setForm({ ...form, category: e.target.value })}
              style={{ display: "block", marginBottom: 8, padding: 10, width: "100%" }}
            />

            <input
              placeholder="Description"
              value={form.description}
              onChange={(e) => setForm({ ...form, description: e.target.value })}
              style={{ display: "block", marginBottom: 8, padding: 10, width: "100%" }}
            />

            <input
              placeholder="Image URL (optional)"
              value={form.imageUrl}
              onChange={(e) => setForm({ ...form, imageUrl: e.target.value })}
              style={{ display: "block", marginBottom: 8, padding: 10, width: "100%" }}
            />

            {form.imageUrl?.trim() ? (
              <img
                src={form.imageUrl}
                alt="preview"
                style={{ width: "100%", maxWidth: 520, borderRadius: 12, marginBottom: 10 }}
                onError={(e) => (e.currentTarget.style.display = "none")}
              />
            ) : null}

            {!editingId ? (
              <button onClick={addProduct} style={{ padding: "10px 14px" }}>
                ➕ Add
              </button>
            ) : (
              <div style={{ display: "flex", gap: 10 }}>
                <button onClick={updateProduct} style={{ padding: "10px 14px" }}>
                  ✅ Update
                </button>
                <button onClick={resetForm} style={{ padding: "10px 14px" }}>
                  ✖ Cancel
                </button>
              </div>
            )}
          </div>

          <h2 style={{ marginTop: 0 }}>Products</h2>

          {products.length === 0 ? (
            <p>No products yet</p>
          ) : (
            products.map((p) => (
              <div
                key={p._id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 10,
                  display: "flex",
                  justifyContent: "space-between",
                  alignItems: "center",
                  gap: 10,
                }}
              >
                <div style={{ flex: 1 }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                    <b>{p.name}</b>
                    <b>${Number(p.price).toFixed(2)}</b>
                  </div>
                  <div style={{ fontSize: 12, opacity: 0.8 }}>{p.description}</div>
                  <div style={{ fontSize: 12, opacity: 0.7 }}>Category: {p.category}</div>
                  {p.imageUrl ? (
                    <div style={{ marginTop: 8 }}>
                      <img
                        src={p.imageUrl}
                        alt={p.name}
                        style={{ width: 120, borderRadius: 10 }}
                        onError={(e) => (e.currentTarget.style.display = "none")}
                      />
                    </div>
                  ) : null}
                </div>

                <div style={{ display: "flex", gap: 8 }}>
                  <button onClick={() => startEdit(p)} style={{ padding: "8px 12px" }}>
                    ✏️ Edit
                  </button>
                  <button onClick={() => removeProduct(p._id)} style={{ padding: "8px 12px" }}>
                    🗑️ Delete
                  </button>
                </div>
              </div>
            ))
          )}
        </>
      )}

      {/* ORDERS TAB */}
      {tab === "orders" && (
        <>
          <h2 style={{ marginTop: 0 }}>Orders</h2>

          {orders.length === 0 ? (
            <p>No orders yet</p>
          ) : (
            orders.map((o) => (
              <div
                key={o._id}
                style={{
                  border: "1px solid #ddd",
                  borderRadius: 12,
                  padding: 12,
                  marginBottom: 12,
                }}
              >
                <div style={{ display: "flex", justifyContent: "space-between", gap: 10 }}>
                  <div>
                    <b>Order:</b> {o._id}
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      {new Date(o.createdAt).toLocaleString()}
                    </div>
                  </div>

                  <div style={{ textAlign: "right" }}>
                    <b>Subtotal:</b> ${Number(o.subtotal || 0).toFixed(2)}
                    <div style={{ marginTop: 6 }}>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", justifyContent: "flex-end" }}>
  {["NEW", "PREPARING", "READY", "COMPLETED", "CANCELLED"].map((s) => (
    <button
      key={s}
      onClick={() => changeOrderStatus(o._id, s)}
      style={{
        padding: "8px 10px",
        borderRadius: 10,
        border: "1px solid #ccc",
        background: (o.status || "NEW") === s ? "#eee" : "white",
        fontWeight: (o.status || "NEW") === s ? "bold" : "normal",
        cursor: "pointer",
      }}
    >
      {s}
    </button>
  ))}
</div>
                    </div>
                  </div>
                </div>

                <hr style={{ margin: "10px 0" }} />

                <div style={{ marginBottom: 8 }}>
                  <b>Customer:</b> {o.customer?.name || "-"} | {o.customer?.phone || "-"}
                  <div style={{ fontSize: 12, opacity: 0.85 }}>
                    <b>Address:</b> {o.customer?.address || "-"}
                  </div>
                </div>

                <b>Items:</b>
                <ul style={{ marginTop: 6 }}>
                  {(o.items || []).map((it, idx) => (
                    <li key={idx}>
                      {it.name} — ${Number(it.price).toFixed(2)} × {it.qty}
                    </li>
                  ))}
                </ul>
              </div>
            ))
          )}
        </>
      )}
    </div>
  );
}