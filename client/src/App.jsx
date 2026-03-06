import { useEffect, useMemo, useState } from "react";
import axios from "axios";

const API = "http://localhost:5050";
const CART_KEY = "taco_cart_v1";
const LAST_ORDER_KEY = "taco_last_order_id_v1";

export default function App() {
  const [products, setProducts] = useState([]);

  // filters
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("All");

  // cart
  const [cart, setCart] = useState(() => {
    try {
      return JSON.parse(localStorage.getItem(CART_KEY) || "[]");
    } catch {
      return [];
    }
  });

  // customer info
  const [customer, setCustomer] = useState({ name: "", phone: "", address: "" });
  const [msg, setMsg] = useState("");

  // order status
  const [lastOrderId, setLastOrderId] = useState(() => localStorage.getItem(LAST_ORDER_KEY) || "");
  const [lastOrder, setLastOrder] = useState(null);
  const [loadingOrder, setLoadingOrder] = useState(false);

  async function loadProducts() {
    const res = await axios.get(`${API}/api/products`);
    setProducts(res.data);
  }

  useEffect(() => {
    loadProducts();
  }, []);

  // persist cart
  useEffect(() => {
    localStorage.setItem(CART_KEY, JSON.stringify(cart));
  }, [cart]);

  // persist last order id
  useEffect(() => {
    if (lastOrderId) localStorage.setItem(LAST_ORDER_KEY, lastOrderId);
    else localStorage.removeItem(LAST_ORDER_KEY);
  }, [lastOrderId]);

  const categories = useMemo(() => {
    const set = new Set(products.map((p) => p.category || "Tacos"));
    return ["All", ...Array.from(set)];
  }, [products]);

  const filteredProducts = useMemo(() => {
    const s = search.trim().toLowerCase();
    return products.filter((p) => {
      const matchesCategory = category === "All" || (p.category || "Tacos") === category;
      const matchesSearch =
        !s ||
        (p.name || "").toLowerCase().includes(s) ||
        (p.description || "").toLowerCase().includes(s);
      return matchesCategory && matchesSearch;
    });
  }, [products, search, category]);

  const subtotal = useMemo(() => {
    return cart.reduce((sum, it) => sum + Number(it.price) * Number(it.qty), 0);
  }, [cart]);

  function addToCart(p) {
    setMsg("");
    setCart((prev) => {
      const found = prev.find((x) => x._id === p._id);
      if (found) {
        return prev.map((x) => (x._id === p._id ? { ...x, qty: x.qty + 1 } : x));
      }
      return [
        ...prev,
        {
          _id: p._id,
          name: p.name,
          price: Number(p.price),
          qty: 1,
        },
      ];
    });
  }

  function incQty(id) {
    setCart((prev) => prev.map((x) => (x._id === id ? { ...x, qty: x.qty + 1 } : x)));
  }

  function decQty(id) {
    setCart((prev) =>
      prev.map((x) => (x._id === id ? { ...x, qty: Math.max(1, x.qty - 1) } : x))
    );
  }

  function removeFromCart(id) {
    setCart((prev) => prev.filter((x) => x._id !== id));
  }

  function clearCart() {
    setCart([]);
  }

  async function fetchOrderStatus(orderId) {
    if (!orderId) return;
    setLoadingOrder(true);
    try {
      const res = await axios.get(`${API}/api/orders/${orderId}`);
      setLastOrder(res.data);
    } catch (e) {
      setLastOrder(null);
      setMsg(e.response?.data?.message || "❌ Could not load order");
    } finally {
      setLoadingOrder(false);
    }
  }

  // ✅ AUTO REFRESH: load now + refresh every 10 seconds when lastOrderId exists/changes
  useEffect(() => {
    if (!lastOrderId) return;

    fetchOrderStatus(lastOrderId); // load once immediately

    const interval = setInterval(() => {
      fetchOrderStatus(lastOrderId);
    }, 10000);

    return () => clearInterval(interval);
  }, [lastOrderId]);

  async function placeOrder() {
    setMsg("");

    if (cart.length === 0) return setMsg("❌ Cart is empty");
    if (!customer.name.trim()) return setMsg("❌ Enter your name");
    if (!customer.phone.trim()) return setMsg("❌ Enter your phone");
    if (!customer.address.trim()) return setMsg("❌ Enter delivery address");

    try {
      const res = await axios.post(`${API}/api/orders`, {
        items: cart.map((c) => ({
          productId: c._id,
          name: c.name,
          price: c.price,
          qty: c.qty,
        })),
        customer,
      });

      const newOrder = res.data;
      setMsg("✅ Order placed!");
      clearCart();

      // save order id so customer can track
      setLastOrderId(newOrder._id);
      setLastOrder(newOrder);

      setCustomer({ name: "", phone: "", address: "" });
    } catch (e) {
      setMsg(e.response?.data?.message || "❌ Order failed");
    }
  }

  function clearLastOrder() {
    setLastOrderId("");
    setLastOrder(null);
    setMsg("✅ Cleared order history on this browser");
  }

  return (
    <div style={{ padding: 20, fontFamily: "Arial", maxWidth: 1100, margin: "0 auto" }}>
      <h1 style={{ marginBottom: 8 }}>🌮 Taco Shop</h1>
      <p style={{ marginTop: 0, opacity: 0.8 }}>
        Browse tacos, add to cart, place order, and track status.
      </p>

      {msg && (
        <div style={{ border: "1px solid #ccc", padding: 10, borderRadius: 10, marginBottom: 12 }}>
          {msg}
        </div>
      )}

      {/* My Order Status */}
      <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, marginBottom: 16 }}>
        <h2 style={{ marginTop: 0 }}>📦 My Order Status</h2>

        {!lastOrderId ? (
          <p>No order placed yet on this browser.</p>
        ) : (
          <>
            <div style={{ display: "flex", justifyContent: "space-between", gap: 10, flexWrap: "wrap" }}>
              <div>
                <b>Order ID:</b> {lastOrderId}
                <div style={{ fontSize: 12, opacity: 0.8 }}>
                  {lastOrder?.createdAt ? new Date(lastOrder.createdAt).toLocaleString() : ""}
                </div>
              </div>

              <div style={{ textAlign: "right" }}>
                <b>Status:</b> {lastOrder?.status || "Loading..."}
                <div style={{ marginTop: 8, display: "flex", gap: 8, justifyContent: "flex-end", flexWrap: "wrap" }}>
                  <button
                    onClick={() => fetchOrderStatus(lastOrderId)}
                    style={{ padding: "8px 12px" }}
                    disabled={loadingOrder}
                  >
                    🔄 Refresh
                  </button>
                  <button onClick={clearLastOrder} style={{ padding: "8px 12px" }}>
                    🧹 Clear
                  </button>
                </div>
              </div>
            </div>

            {lastOrder?.items?.length ? (
              <>
                <hr style={{ margin: "12px 0" }} />
                <b>Items:</b>
                <ul style={{ marginTop: 6 }}>
                  {lastOrder.items.map((it, idx) => (
                    <li key={idx}>
                      {it.name} — ${Number(it.price).toFixed(2)} × {it.qty}
                    </li>
                  ))}
                </ul>
                <div style={{ fontWeight: "bold" }}>
                  Subtotal: ${Number(lastOrder.subtotal || 0).toFixed(2)}
                </div>
              </>
            ) : null}
          </>
        )}
      </div>

      {/* Filters */}
      <div style={{ display: "flex", gap: 10, alignItems: "center", marginBottom: 15, flexWrap: "wrap" }}>
        <input
          placeholder="Search tacos..."
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          style={{ padding: 10, width: 260, borderRadius: 10, border: "1px solid #ccc" }}
        />

        <select
          value={category}
          onChange={(e) => setCategory(e.target.value)}
          style={{ padding: 10, borderRadius: 10, border: "1px solid #ccc" }}
        >
          {categories.map((c) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <button onClick={() => { setSearch(""); setCategory("All"); }} style={{ padding: 10 }}>
          Reset
        </button>
      </div>

      <div style={{ display: "grid", gridTemplateColumns: "2fr 1fr", gap: 16 }}>
        {/* Products */}
        <div>
          <h2 style={{ marginTop: 0 }}>Menu</h2>

          {filteredProducts.length === 0 ? (
            <p>No items match your filters.</p>
          ) : (
            filteredProducts.map((p) => (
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
                </div>

                <button onClick={() => addToCart(p)} style={{ padding: "8px 12px" }}>
                  ➕ Add
                </button>
              </div>
            ))
          )}
        </div>

        {/* Cart */}
        <div style={{ border: "1px solid #ddd", borderRadius: 12, padding: 12, height: "fit-content", position: "sticky", top: 12 }}>
          <h2 style={{ marginTop: 0 }}>🛒 Cart</h2>

          {cart.length === 0 ? (
            <p>Cart is empty</p>
          ) : (
            <>
              {cart.map((c) => (
                <div
                  key={c._id}
                  style={{
                    display: "flex",
                    justifyContent: "space-between",
                    alignItems: "center",
                    borderBottom: "1px solid #eee",
                    padding: "8px 0",
                    gap: 8,
                  }}
                >
                  <div style={{ flex: 1 }}>
                    <div style={{ fontWeight: "bold" }}>{c.name}</div>
                    <div style={{ fontSize: 12, opacity: 0.8 }}>
                      ${Number(c.price).toFixed(2)} × {c.qty} = ${(Number(c.price) * c.qty).toFixed(2)}
                    </div>
                  </div>

                  <div style={{ display: "flex", gap: 6, alignItems: "center" }}>
                    <button onClick={() => decQty(c._id)} style={{ padding: "4px 8px" }}>-</button>
                    <button onClick={() => incQty(c._id)} style={{ padding: "4px 8px" }}>+</button>
                    <button onClick={() => removeFromCart(c._id)} style={{ padding: "4px 8px" }}>🗑️</button>
                  </div>
                </div>
              ))}

              <div style={{ marginTop: 10, fontWeight: "bold" }}>
                Subtotal: ${subtotal.toFixed(2)}
              </div>

              <button onClick={clearCart} style={{ marginTop: 10, padding: 10, width: "100%" }}>
                Clear cart
              </button>

              <hr style={{ margin: "14px 0" }} />

              <h3 style={{ margin: "8px 0" }}>Delivery Info</h3>

              <input
                placeholder="Your name"
                value={customer.name}
                onChange={(e) => setCustomer({ ...customer, name: e.target.value })}
                style={{ padding: 10, width: "100%", borderRadius: 10, border: "1px solid #ccc", marginBottom: 8 }}
              />
              <input
                placeholder="Phone"
                value={customer.phone}
                onChange={(e) => setCustomer({ ...customer, phone: e.target.value })}
                style={{ padding: 10, width: "100%", borderRadius: 10, border: "1px solid #ccc", marginBottom: 8 }}
              />
              <input
                placeholder="Address"
                value={customer.address}
                onChange={(e) => setCustomer({ ...customer, address: e.target.value })}
                style={{ padding: 10, width: "100%", borderRadius: 10, border: "1px solid #ccc", marginBottom: 8 }}
              />

              <button onClick={placeOrder} style={{ marginTop: 10, padding: 12, width: "100%", fontWeight: "bold" }}>
                ✅ Place Order
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}