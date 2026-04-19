/**
 * RegisterProduct.js
 * Manufacturer-only form to register new products on-chain
 * Author: Husnain Ali
 */

import React, { useState } from "react";
import { registerProduct, ROLE_NAMES, parseError } from "../utils/contractHelper";

const s = {
  page:    { maxWidth:640, margin:"0 auto", padding:"32px 24px" },
  title:   { fontSize:"1.5rem", fontWeight:700, marginBottom:4 },
  sub:     { fontSize:"0.85rem", color:"#64748b", marginBottom:32 },
  card:    { background:"#1a1a2e", border:"1px solid #1e293b", borderRadius:14, padding:"28px" },
  label:   { fontSize:"0.8rem", color:"#94a3b8", marginBottom:6, display:"block", fontWeight:500 },
  input:   { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none", transition:"border .2s" },
  textarea:{ background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none", resize:"vertical", minHeight:90, fontFamily:"inherit" },
  group:   { marginBottom:20 },
  btn:     { background:"linear-gradient(135deg,#7c3aed,#4f46e5)", color:"#fff", border:"none", borderRadius:10, padding:"12px 28px", fontSize:"0.95rem", fontWeight:600, cursor:"pointer", width:"100%", transition:"opacity .2s" },
  btnDisabled: { opacity:0.5, cursor:"not-allowed" },
  alert:   (type) => ({
    padding:"14px 18px", borderRadius:10, marginBottom:20, fontSize:"0.875rem",
    background: type==="error" ? "#450a0a" : type==="success" ? "#14532d" : "#1e1b4b",
    border: `1px solid ${type==="error" ? "#ef4444" : type==="success" ? "#22c55e" : "#818cf8"}`,
    color: type==="error" ? "#fecaca" : type==="success" ? "#bbf7d0" : "#c7d2fe",
  }),
  lockCard: { background:"#1a1a2e", border:"1px solid #334155", borderRadius:14, padding:"40px 28px", textAlign:"center", color:"#64748b" },
  lockIcon: { fontSize:40, marginBottom:12 },
  txRow:   { display:"flex", gap:8, alignItems:"center", marginTop:4, flexWrap:"wrap" },
  txLink:  { color:"#818cf8", fontSize:"0.8rem", fontFamily:"monospace", wordBreak:"break-all" },
};

export default function RegisterProduct({ signer, role, toast }) {
  const [name,        setName]        = useState("");
  const [description, setDescription] = useState("");
  const [loading,     setLoading]     = useState(false);
  const [result,      setResult]      = useState(null);

  const isManufacturer = role === 1;

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!name.trim()) { toast("Product name is required.", "error"); return; }
    setLoading(true);
    setResult(null);
    try {
      const res = await registerProduct(signer, name.trim(), description.trim());
      setResult(res);
      toast(`Product #${res.productId} registered successfully!`, "success");
      setName("");
      setDescription("");
    } catch (err) {
      toast(parseError(err), "error");
    } finally {
      setLoading(false);
    }
  };

  if (!isManufacturer) {
    return (
      <div style={s.page} className="fade-in">
        <h1 style={s.title}>Register Product</h1>
        <div style={s.lockCard}>
          <div style={s.lockIcon}>🔒</div>
          <p style={{ fontSize:"0.95rem", marginBottom:8 }}>Access Restricted</p>
          <p style={{ fontSize:"0.85rem" }}>
            Only <b style={{ color:"#f59e0b" }}>Manufacturers</b> can register products.
            <br/>Your current role is <b style={{ color:"#a78bfa" }}>{ROLE_NAMES[role ?? 0]}</b>.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div style={s.page} className="fade-in">
      <h1 style={s.title}>Register Product</h1>
      <p style={s.sub}>Add a new product to the supply chain — Husnain Ali</p>

      <div style={s.card}>
        {result && (
          <div style={s.alert("success")}>
            <b>Product Registered!</b>
            <div style={s.txRow}>
              <span style={{ color:"#86efac", fontSize:"0.82rem" }}>Product ID: <b>#{result.productId}</b></span>
            </div>
            <div style={s.txRow}>
              <span style={{ color:"#86efac", fontSize:"0.78rem" }}>Tx: </span>
              <span style={s.txLink}>{result.txHash}</span>
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit}>
          <div style={s.group}>
            <label style={s.label}>Product Name *</label>
            <input
              style={s.input}
              placeholder="e.g. Organic Coffee Beans – Batch A"
              value={name}
              onChange={e => setName(e.target.value)}
              disabled={loading}
            />
          </div>

          <div style={s.group}>
            <label style={s.label}>Description</label>
            <textarea
              style={s.textarea}
              placeholder="Batch number, origin, specifications…"
              value={description}
              onChange={e => setDescription(e.target.value)}
              disabled={loading}
            />
          </div>

          <button
            type="submit"
            style={{ ...s.btn, ...(loading ? s.btnDisabled : {}) }}
            disabled={loading}
          >
            {loading ? (
              <span style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                <span className="spinner" /> Registering on blockchain…
              </span>
            ) : "Register Product"}
          </button>
        </form>
      </div>
    </div>
  );
}
