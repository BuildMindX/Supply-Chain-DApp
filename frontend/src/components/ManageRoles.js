/**
 * ManageRoles.js
 * Admin-only panel to assign / revoke roles
 * Author: Husnain Ali
 */

import React, { useState } from "react";
import { assignRole, revokeRole, getRoleOf, ROLE_NAMES, ROLE_COLORS, parseError } from "../utils/contractHelper";

const ROLES = [
  { value: 1, label: "Manufacturer" },
  { value: 2, label: "Distributor"  },
  { value: 3, label: "Retailer"     },
  { value: 4, label: "Customer"     },
];

const s = {
  page:      { maxWidth:640, margin:"0 auto", padding:"32px 24px" },
  title:     { fontSize:"1.5rem", fontWeight:700, marginBottom:4 },
  sub:       { fontSize:"0.85rem", color:"#64748b", marginBottom:32 },
  card:      { background:"#1a1a2e", border:"1px solid #1e293b", borderRadius:14, padding:"28px", marginBottom:20 },
  sectionHd: { fontSize:"1rem", fontWeight:600, marginBottom:18, color:"#a78bfa" },
  label:     { fontSize:"0.8rem", color:"#94a3b8", marginBottom:6, display:"block", fontWeight:500 },
  input:     { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none" },
  select:    { background:"#0f172a", border:"1px solid #334155", borderRadius:8, color:"#e2e8f0", padding:"10px 14px", fontSize:"0.9rem", width:"100%", outline:"none" },
  group:     { marginBottom:18 },
  row:       { display:"flex", gap:10 },
  btn:       { background:"linear-gradient(135deg,#7c3aed,#4f46e5)", color:"#fff", border:"none", borderRadius:10, padding:"12px 28px", fontSize:"0.95rem", fontWeight:600, cursor:"pointer", flex:1 },
  revokeBtn: { background:"#450a0a", color:"#fca5a5", border:"1px solid #dc2626", borderRadius:10, padding:"12px 28px", fontSize:"0.9rem", fontWeight:600, cursor:"pointer", flex:1 },
  btnDisabled: { opacity:0.5, cursor:"not-allowed" },
  alert:     (type)=>({
    padding:"12px 16px", borderRadius:10, marginBottom:16, fontSize:"0.875rem",
    background: type==="error" ? "#450a0a" : type==="success" ? "#14532d" : "#1e1b4b",
    border: `1px solid ${type==="error" ? "#ef4444" : type==="success" ? "#22c55e" : "#818cf8"}`,
    color: type==="error" ? "#fecaca" : type==="success" ? "#bbf7d0" : "#c7d2fe",
  }),
  roleBadge: (role)=>({
    display:"inline-block", padding:"4px 14px", borderRadius:99,
    fontSize:"0.82rem", fontWeight:600,
    background:`${ROLE_COLORS[ROLE_NAMES[role]]}20`,
    color: ROLE_COLORS[ROLE_NAMES[role]],
    border:`1px solid ${ROLE_COLORS[ROLE_NAMES[role]]}40`,
  }),
  lookupBox: { background:"#0f172a", borderRadius:10, padding:"14px 16px", marginTop:12, fontSize:"0.875rem" },
  lockCard:  { background:"#1a1a2e", border:"1px solid #334155", borderRadius:14, padding:"40px 28px", textAlign:"center", color:"#64748b" },
  lockIcon:  { fontSize:40, marginBottom:12 },
  divider:   { border:"none", borderTop:"1px solid #1e293b", margin:"20px 0" },
};

export default function ManageRoles({ signer, provider, role, account, toast, onRoleRefresh }) {
  const [assignAddr, setAssignAddr] = useState(account || "");
  const [assignRole_,setAssignRole_]= useState("1");
  const [revokeAddr, setRevokeAddr] = useState("");
  const [lookupAddr, setLookupAddr] = useState("");
  const [lookedUpRole, setLookedUpRole] = useState(null);
  const [loading,    setLoading]    = useState({ assign:false, revoke:false, lookup:false });
  const [msg,        setMsg]        = useState({ assign:null, revoke:null });

  const isAdmin = account && role !== undefined;  // Admin is deployer; check via contract if needed

  const handleAssign = async (e) => {
    e.preventDefault();
    setLoading(l => ({...l, assign:true})); setMsg(m=>({...m, assign:null}));
    try {
      const res = await assignRole(signer, assignAddr.trim(), Number(assignRole_));
      setMsg(m=>({...m, assign:{ type:"success", text:`Role assigned! Tx: ${res.txHash.slice(0,16)}…` }}));
      toast(`${ROLE_NAMES[Number(assignRole_)]} role assigned to ${assignAddr.slice(0,10)}…`, "success");
      setAssignAddr("");
      setTimeout(() => window.location.reload(), 3000);
    } catch (e) {
      const txt = parseError(e);
      setMsg(m=>({...m, assign:{ type:"error", text:txt }}));
      toast(txt, "error");
    } finally { setLoading(l=>({...l, assign:false})); }
  };

  const handleRevoke = async (e) => {
    e.preventDefault();
    setLoading(l=>({...l, revoke:true})); setMsg(m=>({...m, revoke:null}));
    try {
      const res = await revokeRole(signer, revokeAddr.trim());
      setMsg(m=>({...m, revoke:{ type:"success", text:`Role revoked. Tx: ${res.txHash.slice(0,16)}…` }}));
      toast("Role revoked successfully.", "success");
      setRevokeAddr("");
      if (onRoleRefresh) onRoleRefresh();
    } catch (e) {
      const txt = parseError(e);
      setMsg(m=>({...m, revoke:{ type:"error", text:txt }}));
      toast(txt, "error");
    } finally { setLoading(l=>({...l, revoke:false})); }
  };

  const handleLookup = async (e) => {
    e.preventDefault();
    setLoading(l=>({...l, lookup:true})); setLookedUpRole(null);
    try {
      const r = await getRoleOf(provider, lookupAddr.trim());
      setLookedUpRole(r);
    } catch (e) { toast(parseError(e), "error"); }
    finally { setLoading(l=>({...l, lookup:false})); }
  };

  return (
    <div style={s.page} className="fade-in">
      <h1 style={s.title}>Manage Roles</h1>
      <p style={s.sub}>Assign or revoke participant roles — Husnain Ali</p>

      {/* Assign Role */}
      <div style={s.card}>
        <div style={s.sectionHd}>Assign Role</div>
        {msg.assign && <div style={s.alert(msg.assign.type)}>{msg.assign.text}</div>}
        <form onSubmit={handleAssign}>
          <div style={s.group}>
            <label style={s.label}>Wallet Address</label>
            <input style={s.input} placeholder="0x…" value={assignAddr} onChange={e=>setAssignAddr(e.target.value)} />
          </div>
          <div style={s.group}>
            <label style={s.label}>Role</label>
            <select style={s.select} value={assignRole_} onChange={e=>setAssignRole_(e.target.value)}>
              {ROLES.map(r => <option key={r.value} value={r.value}>{r.label}</option>)}
            </select>
          </div>
          <button type="submit" style={{ ...s.btn, ...(loading.assign ? s.btnDisabled:{}) }} disabled={loading.assign}>
            {loading.assign ? <span style={{display:"flex",gap:8,alignItems:"center",justifyContent:"center"}}><span className="spinner"/>Assigning…</span> : "Assign Role"}
          </button>
        </form>
      </div>

      {/* Revoke Role */}
      <div style={s.card}>
        <div style={s.sectionHd}>Revoke Role</div>
        {msg.revoke && <div style={s.alert(msg.revoke.type)}>{msg.revoke.text}</div>}
        <form onSubmit={handleRevoke}>
          <div style={s.group}>
            <label style={s.label}>Wallet Address</label>
            <input style={s.input} placeholder="0x…" value={revokeAddr} onChange={e=>setRevokeAddr(e.target.value)} />
          </div>
          <button type="submit" style={{ ...s.revokeBtn, ...(loading.revoke ? s.btnDisabled:{}) }} disabled={loading.revoke}>
            {loading.revoke ? <span style={{display:"flex",gap:8,alignItems:"center",justifyContent:"center"}}><span className="spinner"/>Revoking…</span> : "Revoke Role"}
          </button>
        </form>
      </div>

      {/* Lookup Role */}
      <div style={s.card}>
        <div style={s.sectionHd}>Lookup Role</div>
        <form onSubmit={handleLookup}>
          <div style={s.group}>
            <label style={s.label}>Wallet Address</label>
            <div style={s.row}>
              <input style={s.input} placeholder="0x…" value={lookupAddr} onChange={e=>setLookupAddr(e.target.value)} />
              <button type="submit" style={{ ...s.btn, flex:"0 0 auto", padding:"10px 20px", fontSize:"0.85rem" }} disabled={loading.lookup}>
                {loading.lookup ? <span className="spinner"/> : "Check"}
              </button>
            </div>
          </div>
          {lookedUpRole !== null && (
            <div style={s.lookupBox}>
              Role: <span style={s.roleBadge(lookedUpRole)}>{ROLE_NAMES[lookedUpRole]}</span>
            </div>
          )}
        </form>
      </div>
    </div>
  );
}
