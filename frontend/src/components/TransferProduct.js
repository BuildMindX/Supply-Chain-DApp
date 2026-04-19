/**
 * TransferProduct.js
 * Role-aware ownership transfer form
 * Author: Husnain Ali
 */

import React, { useState } from "react";
import {
  transferToDistributor, transferToRetailer, deliverToCustomer,
  getProduct, ROLE_NAMES, parseError, STATUS_COLORS,
} from "../utils/contractHelper";

const s = {
  page:    { maxWidth:640, margin:"0 auto", padding:"32px 24px" },
  title:   { fontSize:"1.5rem", fontWeight:700, marginBottom:4 },
  sub:     { fontSize:"0.85rem", color:"#64748b", marginBottom:32 },
  card:    { background:"#1a1a2e", border:"1px solid #1e293b", borderRadius:14, padding:"28px" },
  label:   { fontSize:"0.8rem", color:"#94a3b8", marginBottom:6, display:"block", fontWeight:500 },
  input:   { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none" },
  group:   { marginBottom:20 },
  row:     { display:"flex", gap:10, alignItems:"flex-end" },
  btn:     { background:"linear-gradient(135deg,#7c3aed,#4f46e5)", color:"#fff", border:"none", borderRadius:10, padding:"12px 28px", fontSize:"0.95rem", fontWeight:600, cursor:"pointer", width:"100%", transition:"opacity .2s" },
  smallBtn:{ background:"#1e293b", color:"#94a3b8", border:"1px solid #334155", borderRadius:8, padding:"10px 16px", fontSize:"0.85rem", cursor:"pointer", whiteSpace:"nowrap" },
  btnDisabled: { opacity:0.5, cursor:"not-allowed" },
  productInfo: { background:"#0f172a", border:"1px solid #1e293b", borderRadius:10, padding:"16px", marginBottom:20 },
  piRow:   { display:"flex", justifyContent:"space-between", alignItems:"center", marginBottom:6, fontSize:"0.85rem" },
  piLabel: { color:"#64748b" },
  piVal:   { color:"#e2e8f0", fontWeight:500 },
  pill:    (c)=>({ display:"inline-block", padding:"2px 10px", borderRadius:99, fontSize:"0.75rem", fontWeight:600, background:`${c}20`, color:c, border:`1px solid ${c}40` }),
  alert:   (type) => ({
    padding:"14px 18px", borderRadius:10, marginBottom:20, fontSize:"0.875rem",
    background: type==="error" ? "#450a0a" : type==="success" ? "#14532d" : "#1e1b4b",
    border: `1px solid ${type==="error" ? "#ef4444" : type==="success" ? "#22c55e" : "#818cf8"}`,
    color: type==="error" ? "#fecaca" : type==="success" ? "#bbf7d0" : "#c7d2fe",
  }),
  infoBox: { background:"#1e1b4b", border:"1px solid #4338ca", borderRadius:10, padding:"14px 18px", marginBottom:20, fontSize:"0.85rem", color:"#c7d2fe" },
  lockCard: { background:"#1a1a2e", border:"1px solid #334155", borderRadius:14, padding:"40px 28px", textAlign:"center", color:"#64748b" },
  lockIcon: { fontSize:40, marginBottom:12 },
};

// Role 1 → transfers to Distributor, Role 2 → Retailer, Role 3 → Customer
const TRANSFER_CONFIG = {
  1: { label:"Transfer to Distributor", targetRole:"Distributor", fn: transferToDistributor, expectedStatus:"Manufactured" },
  2: { label:"Transfer to Retailer",    targetRole:"Retailer",    fn: transferToRetailer,    expectedStatus:"In Transit"   },
  3: { label:"Deliver to Customer",     targetRole:"Customer",    fn: deliverToCustomer,     expectedStatus:"At Retailer"  },
};

export default function TransferProduct({ signer, provider, role, toast }) {
  const [productId,    setProductId]    = useState("");
  const [targetAddr,   setTargetAddr]   = useState("");
  const [loading,      setLoading]      = useState(false);
  const [lookupLoading,setLookupLoading]= useState(false);
  const [product,      setProduct]      = useState(null);
  const [txHash,       setTxHash]       = useState("");

  const config = TRANSFER_CONFIG[role];

  const lookupProduct = async () => {
    if (!productId) return;
    setLookupLoading(true);
    setProduct(null);
    try {
      const p = await getProduct(provider, Number(productId));
      setProduct(p);
    } catch (e) {
      toast(parseError(e), "error");
    } finally {
      setLookupLoading(false);
    }
  };

  const handleTransfer = async (e) => {
    e.preventDefault();
    if (!product)     { toast("Look up a product first.", "error"); return; }
    if (!targetAddr)  { toast("Enter the recipient address.", "error"); return; }
    setLoading(true);
    setTxHash("");
    try {
      const res = await config.fn(signer, product.id, targetAddr.trim());
      setTxHash(res.txHash);
      toast(`Ownership transferred! Tx: ${res.txHash.slice(0,14)}…`, "success");
      setProduct(null); setProductId(""); setTargetAddr("");
    } catch (e) {
      toast(parseError(e), "error");
    } finally {
      setLoading(false);
    }
  };

  if (!config) {
    return (
      <div style={s.page} className="fade-in">
        <h1 style={s.title}>Transfer Ownership</h1>
        <div style={s.lockCard}>
          <div style={s.lockIcon}>🔒</div>
          <p style={{ fontSize:"0.95rem", marginBottom:8 }}>Access Restricted</p>
          <p style={{ fontSize:"0.85rem" }}>
            Transfers are available to Manufacturers, Distributors, and Retailers only.
            <br/>Your current role: <b style={{ color:"#a78bfa" }}>{ROLE_NAMES[role ?? 0]}</b>
          </p>
        </div>
      </div>
    );
  }

  const statusColor = STATUS_COLORS[product?.status] || "#94a3b8";

  return (
    <div style={s.page} className="fade-in">
      <h1 style={s.title}>Transfer Ownership</h1>
      <p style={s.sub}>{config.label} — Husnain Ali</p>

      <div style={s.card}>
        <div style={s.infoBox}>
          As a <b>{ROLE_NAMES[role]}</b>, you can transfer products that are in
          <b> {config.expectedStatus}</b> status to a <b>{config.targetRole}</b>.
        </div>

        {/* Step 1: Look up product */}
        <div style={s.group}>
          <label style={s.label}>Step 1 — Enter Product ID</label>
          <div style={s.row}>
            <input
              style={s.input}
              type="number"
              min="1"
              placeholder="e.g. 1"
              value={productId}
              onChange={e => setProductId(e.target.value)}
            />
            <button
              type="button"
              style={s.smallBtn}
              onClick={lookupProduct}
              disabled={lookupLoading}
            >
              {lookupLoading ? <span className="spinner" /> : "Lookup"}
            </button>
          </div>
        </div>

        {/* Product details */}
        {product && (
          <div style={s.productInfo}>
            <div style={s.piRow}>
              <span style={s.piLabel}>Product</span>
              <span style={s.piVal}><b>#{product.id}</b> – {product.name}</span>
            </div>
            <div style={s.piRow}>
              <span style={s.piLabel}>Status</span>
              <span style={s.pill(statusColor)}>{product.status}</span>
            </div>
            <div style={s.piRow}>
              <span style={s.piLabel}>Current Owner</span>
              <span style={{ ...s.piVal, fontFamily:"monospace", fontSize:"0.8rem" }}>
                {product.currentOwner.slice(0,10)}…{product.currentOwner.slice(-6)}
              </span>
            </div>
          </div>
        )}

        {/* Step 2: Recipient */}
        <form onSubmit={handleTransfer}>
          <div style={s.group}>
            <label style={s.label}>Step 2 — {config.targetRole} Address</label>
            <input
              style={s.input}
              placeholder="0x…"
              value={targetAddr}
              onChange={e => setTargetAddr(e.target.value)}
              disabled={loading}
            />
          </div>

          {txHash && (
            <div style={s.alert("success")}>
              <b>Transfer successful!</b>
              <div style={{ fontFamily:"monospace", fontSize:"0.78rem", marginTop:4, wordBreak:"break-all" }}>
                Tx: {txHash}
              </div>
            </div>
          )}

          <button
            type="submit"
            style={{ ...s.btn, ...(loading ? s.btnDisabled : {}) }}
            disabled={loading || !product}
          >
            {loading ? (
              <span style={{ display:"flex", alignItems:"center", justifyContent:"center", gap:8 }}>
                <span className="spinner" /> Submitting transaction…
              </span>
            ) : config.label}
          </button>
        </form>
      </div>
    </div>
  );
}
