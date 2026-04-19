/**
 * ProductHistory.js
 * View product details + full audit trail
 * Author: Husnain Ali
 */

import React, { useState } from "react";
import { getProduct, getProductHistory, STATUS_COLORS, parseError } from "../utils/contractHelper";

const s = {
  page:       { maxWidth:760, margin:"0 auto", padding:"32px 24px" },
  title:      { fontSize:"1.5rem", fontWeight:700, marginBottom:4 },
  sub:        { fontSize:"0.85rem", color:"#64748b", marginBottom:32 },
  card:       { background:"#1a1a2e", border:"1px solid #1e293b", borderRadius:14, padding:"28px", marginBottom:20 },
  label:      { fontSize:"0.8rem", color:"#94a3b8", marginBottom:6, display:"block", fontWeight:500 },
  input:      { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none" },
  row:        { display:"flex", gap:10, alignItems:"flex-end" },
  btn:        { background:"linear-gradient(135deg,#7c3aed,#4f46e5)", color:"#fff", border:"none", borderRadius:8, padding:"10px 20px", fontSize:"0.9rem", fontWeight:600, cursor:"pointer", whiteSpace:"nowrap" },
  infoGrid:   { display:"grid", gridTemplateColumns:"repeat(auto-fit,minmax(180px,1fr))", gap:14, marginBottom:24 },
  infoCell:   { background:"#0f172a", borderRadius:10, padding:"14px" },
  cellLabel:  { fontSize:"0.72rem", color:"#64748b", fontWeight:600, textTransform:"uppercase", letterSpacing:"0.06em", marginBottom:6 },
  cellVal:    { fontSize:"0.9rem", fontWeight:600, color:"#e2e8f0", wordBreak:"break-all" },
  pill:       (c)=>({ display:"inline-block", padding:"3px 12px", borderRadius:99, fontSize:"0.78rem", fontWeight:600, background:`${c}20`, color:c, border:`1px solid ${c}40` }),
  timeline:   { position:"relative", paddingLeft:28 },
  tlLine:     { position:"absolute", left:10, top:0, bottom:0, width:2, background:"linear-gradient(to bottom,#7c3aed,#4f46e5)" },
  tlItem:     { position:"relative", marginBottom:24 },
  tlDot:      (c)=>({ position:"absolute", left:-23, top:4, width:12, height:12, borderRadius:"50%", background:c, boxShadow:`0 0 8px ${c}` }),
  tlCard:     { background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, padding:"14px 16px" },
  tlNote:     { fontSize:"0.88rem", fontWeight:600, marginBottom:8, color:"#e2e8f0" },
  tlMeta:     { display:"flex", flexWrap:"wrap", gap:16, fontSize:"0.75rem", color:"#64748b" },
  tlAddr:     { fontFamily:"monospace", fontSize:"0.75rem", color:"#94a3b8" },
  empty:      { textAlign:"center", padding:"32px 0", color:"#475569", fontSize:"0.9rem" },
  sectionHd:  { fontSize:"1rem", fontWeight:600, marginBottom:16, display:"flex", alignItems:"center", gap:8 },
  badge:      { fontSize:"0.72rem", background:"#1e1b4b", color:"#818cf8", border:"1px solid #4338ca", borderRadius:99, padding:"2px 8px" },
};

function short(addr) {
  return addr && addr !== "0x0000000000000000000000000000000000000000"
    ? `${addr.slice(0,8)}…${addr.slice(-6)}`
    : "Origin";
}

export default function ProductHistory({ provider, toast }) {
  const [productId, setProductId] = useState("");
  const [product,   setProduct]   = useState(null);
  const [history,   setHistory]   = useState([]);
  const [loading,   setLoading]   = useState(false);

  const handleLookup = async (e) => {
    e.preventDefault();
    if (!productId) return;
    setLoading(true);
    setProduct(null); setHistory([]);
    try {
      const [p, h] = await Promise.all([
        getProduct(provider, Number(productId)),
        getProductHistory(provider, Number(productId)),
      ]);
      setProduct(p);
      setHistory(h);
    } catch (err) {
      toast(parseError(err), "error");
    } finally {
      setLoading(false);
    }
  };

  const statusColor = STATUS_COLORS[product?.status] || "#94a3b8";

  return (
    <div style={s.page} className="fade-in">
      <h1 style={s.title}>Product Audit Trail</h1>
      <p style={s.sub}>View full history of any product — Husnain Ali</p>

      {/* Search */}
      <div style={s.card}>
        <form onSubmit={handleLookup}>
          <label style={s.label}>Product ID</label>
          <div style={s.row}>
            <input
              style={s.input}
              type="number"
              min="1"
              placeholder="Enter product ID…"
              value={productId}
              onChange={e => setProductId(e.target.value)}
            />
            <button type="submit" style={s.btn} disabled={loading}>
              {loading ? <span className="spinner" /> : "Search"}
            </button>
          </div>
        </form>
      </div>

      {/* Product details */}
      {product && (
        <div style={s.card} className="fade-in">
          <div style={s.sectionHd}>
            Product Details
            <span style={s.badge}>#{product.id}</span>
          </div>
          <div style={s.infoGrid}>
            <div style={s.infoCell}>
              <div style={s.cellLabel}>Name</div>
              <div style={s.cellVal}>{product.name}</div>
            </div>
            <div style={s.infoCell}>
              <div style={s.cellLabel}>Status</div>
              <div><span style={s.pill(statusColor)}>{product.status}</span></div>
            </div>
            <div style={s.infoCell}>
              <div style={s.cellLabel}>Current Owner</div>
              <div style={{ ...s.cellVal, fontFamily:"monospace", fontSize:"0.78rem" }}>
                {product.currentOwner}
              </div>
            </div>
            <div style={s.infoCell}>
              <div style={s.cellLabel}>Description</div>
              <div style={{ ...s.cellVal, fontSize:"0.85rem", fontWeight:400, color:"#94a3b8" }}>
                {product.description || "—"}
              </div>
            </div>
            <div style={s.infoCell}>
              <div style={s.cellLabel}>Registered</div>
              <div style={{ ...s.cellVal, fontSize:"0.82rem", fontWeight:400 }}>{product.createdAt}</div>
            </div>
          </div>
        </div>
      )}

      {/* Timeline */}
      {history.length > 0 && (
        <div style={s.card} className="fade-in">
          <div style={s.sectionHd}>
            Transfer History
            <span style={s.badge}>{history.length} events</span>
          </div>
          <div style={s.timeline}>
            <div style={s.tlLine} />
            {history.map((h, i) => {
              const color = STATUS_COLORS[h.status] || "#94a3b8";
              return (
                <div key={i} style={s.tlItem}>
                  <div style={s.tlDot(color)} />
                  <div style={s.tlCard}>
                    <div style={s.tlNote}>{h.note}</div>
                    <div style={s.tlMeta}>
                      <span><span style={s.pill(color)}>{h.status}</span></span>
                      <span>From: <span style={s.tlAddr}>{short(h.from)}</span></span>
                      <span>To: <span style={s.tlAddr}>{short(h.to)}</span></span>
                      <span style={{ marginLeft:"auto" }}>{h.timestamp}</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {!loading && product && history.length === 0 && (
        <div style={s.empty}>No history found for this product.</div>
      )}
    </div>
  );
}
