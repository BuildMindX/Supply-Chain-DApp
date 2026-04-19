/**
 * Dashboard.js
 * Overview page – shows stats and all products
 * Author: Husnain Ali
 */

import React, { useEffect, useState, useCallback } from "react";
import {
  getTotalProducts, getProduct, getProductsByOwner,
  ROLE_NAMES, STATUS_NAMES, STATUS_COLORS,
  getContractAddress,
} from "../utils/contractHelper";

const s = {
  page:      { maxWidth: 1200, margin: "0 auto", padding: "32px 24px" },
  title:     { fontSize: "1.5rem", fontWeight: 700, marginBottom: 4 },
  sub:       { fontSize: "0.85rem", color: "#64748b", marginBottom: 28 },
  grid:      { display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(200px, 1fr))", gap: 16, marginBottom: 32 },
  statCard:  (color) => ({
    background: "#1a1a2e", border: `1px solid ${color}30`,
    borderRadius: 12, padding: "20px 22px",
    display: "flex", flexDirection: "column", gap: 4,
  }),
  statNum:   (color) => ({ fontSize: "2rem", fontWeight: 700, color }),
  statLabel: { fontSize: "0.8rem", color: "#64748b", fontWeight: 500 },
  table:     { width: "100%", borderCollapse: "collapse" },
  th:        {
    textAlign: "left", padding: "10px 14px", fontSize: "0.75rem",
    fontWeight: 600, color: "#64748b", textTransform: "uppercase",
    letterSpacing: "0.05em", borderBottom: "1px solid #1e293b",
  },
  td:        { padding: "12px 14px", fontSize: "0.875rem", borderBottom: "1px solid #1a1a2e", verticalAlign: "middle" },
  statusPill:(c)=>({ display:"inline-block", padding:"2px 10px", borderRadius:99, fontSize:"0.75rem", fontWeight:600, background:`${c}20`, color:c, border:`1px solid ${c}40` }),
  mono:      { fontFamily:"monospace", fontSize:"0.8rem", color:"#94a3b8" },
  card:      { background:"#1a1a2e", border:"1px solid #1e293b", borderRadius:14, overflow:"hidden" },
  cardHead:  { padding:"16px 20px", borderBottom:"1px solid #1e293b", display:"flex", justifyContent:"space-between", alignItems:"center" },
  cardTitle: { fontWeight:600, fontSize:"0.95rem" },
  empty:     { textAlign:"center", padding:"48px 0", color:"#475569", fontSize:"0.9rem" },
  refreshBtn:{ background:"none", border:"1px solid #334155", borderRadius:8, color:"#94a3b8", padding:"6px 14px", fontSize:"0.8rem", cursor:"pointer" },
  input:     { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"8px 12px", fontSize:"0.85rem", width:"100%" },
  label:     { fontSize:"0.8rem", color:"#94a3b8", marginBottom:4, display:"block" },
  setupBox:  { background:"#1a1a2e", border:"1px dashed #334155", borderRadius:12, padding:"24px", marginBottom:28 },
  setBtn:    { background:"linear-gradient(135deg,#7c3aed,#4f46e5)", color:"#fff", border:"none", borderRadius:8, padding:"8px 18px", fontSize:"0.85rem", fontWeight:600, cursor:"pointer", marginTop:10 },
};

export default function Dashboard({ account, provider, role }) {
  const [products,  setProducts]  = useState([]);
  const [stats,     setStats]     = useState({ total:0, manufactured:0, inTransit:0, atRetailer:0, delivered:0 });
  const [loading,   setLoading]   = useState(false);
  const [contractAddr, setContractAddr] = useState(getContractAddress());
  const [tempAddr,  setTempAddr]  = useState(getContractAddress());
  const [filter,    setFilter]    = useState("All");

  const loadData = useCallback(async () => {
    if (!provider || !contractAddr) return;
    setLoading(true);
    try {
      const total = await getTotalProducts(provider);
      const all   = [];
      for (let i = 1; i <= total; i++) {
        try { all.push(await getProduct(provider, i)); } catch {}
      }
      setProducts(all);
      setStats({
        total,
        manufactured: all.filter(p => p.status === "Manufactured").length,
        inTransit:    all.filter(p => p.status === "In Transit").length,
        atRetailer:   all.filter(p => p.status === "At Retailer").length,
        delivered:    all.filter(p => p.status === "Delivered").length,
      });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [provider, contractAddr]);

  useEffect(() => { loadData(); }, [loadData]);

  const saveAddress = () => {
    const { setContractAddress } = require("../utils/contractHelper");
    setContractAddress(tempAddr);
    setContractAddr(tempAddr);
  };

  const filtered = filter === "All" ? products : products.filter(p => p.status === filter);

  const statRows = [
    { label:"Total Products", value: stats.total,        color:"#a78bfa" },
    { label:"Manufactured",   value: stats.manufactured, color:"#f59e0b" },
    { label:"In Transit",     value: stats.inTransit,    color:"#3b82f6" },
    { label:"At Retailer",    value: stats.atRetailer,   color:"#8b5cf6" },
    { label:"Delivered",      value: stats.delivered,    color:"#22c55e" },
  ];

  return (
    <div style={s.page} className="fade-in">
      <h1 style={s.title}>Dashboard</h1>
      <p style={s.sub}>Supply chain overview — Husnain Ali</p>

      {/* Contract address setup */}
      {!contractAddr && (
        <div style={s.setupBox}>
          <p style={{ fontSize:"0.9rem", marginBottom:12, color:"#94a3b8" }}>
            Enter the deployed contract address to connect the frontend.
          </p>
          <label style={s.label}>Contract Address</label>
          <input style={s.input} placeholder="0x…" value={tempAddr} onChange={e => setTempAddr(e.target.value)} />
          <button style={s.setBtn} onClick={saveAddress}>Save & Connect</button>
        </div>
      )}

      {/* Stats */}
      <div style={s.grid}>
        {statRows.map(r => (
          <div key={r.label} style={s.statCard(r.color)}>
            <span style={s.statNum(r.color)}>{r.value}</span>
            <span style={s.statLabel}>{r.label}</span>
          </div>
        ))}
      </div>

      {/* Products table */}
      <div style={s.card}>
        <div style={s.cardHead}>
          <span style={s.cardTitle}>All Products</span>
          <div style={{ display:"flex", gap:8, alignItems:"center" }}>
            <select
              value={filter}
              onChange={e => setFilter(e.target.value)}
              style={{ ...s.refreshBtn, background:"#0f172a" }}
            >
              <option value="All">All Statuses</option>
              {STATUS_NAMES.map(n => <option key={n} value={n}>{n}</option>)}
            </select>
            <button style={s.refreshBtn} onClick={loadData}>
              {loading ? "Loading…" : "Refresh"}
            </button>
          </div>
        </div>

        {loading ? (
          <div style={s.empty}><span className="spinner" /></div>
        ) : filtered.length === 0 ? (
          <div style={s.empty}>
            {contractAddr ? "No products found." : "Connect a contract address above."}
          </div>
        ) : (
          <div style={{ overflowX:"auto" }}>
            <table style={s.table}>
              <thead>
                <tr>
                  {["ID","Name","Description","Owner","Status","Created"].map(h => (
                    <th key={h} style={s.th}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map(p => {
                  const color = STATUS_COLORS[p.status] || "#94a3b8";
                  return (
                    <tr key={p.id} style={{ transition:"background .15s" }}>
                      <td style={s.td}><b style={{ color:"#a78bfa" }}>#{p.id}</b></td>
                      <td style={s.td}>{p.name}</td>
                      <td style={{ ...s.td, color:"#94a3b8", maxWidth:200 }}>{p.description}</td>
                      <td style={{ ...s.td, ...s.mono }} title={p.currentOwner}>
                        {p.currentOwner.slice(0,6)}…{p.currentOwner.slice(-4)}
                      </td>
                      <td style={s.td}>
                        <span style={s.statusPill(color)}>{p.status}</span>
                      </td>
                      <td style={{ ...s.td, color:"#64748b", fontSize:"0.78rem" }}>{p.createdAt}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
