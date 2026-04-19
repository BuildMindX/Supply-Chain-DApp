/**
 * App.js – Supply Chain Management DApp
 * Author: Husnain Ali
 *
 * Displays "Husnain Ali" in the header on every page (via Header component).
 * Connects to MetaMask, reads the caller's role from the smart contract,
 * and renders the appropriate pages.
 */

import React, { useState, useEffect, useCallback } from "react";
import Header         from "./components/Header";
import Dashboard      from "./components/Dashboard";
import RegisterProduct from "./components/RegisterProduct";
import TransferProduct from "./components/TransferProduct";
import ProductHistory  from "./components/ProductHistory";
import ManageRoles     from "./components/ManageRoles";
import { connectWallet, getRoleOf, getMyRole, getProvider, parseError } from "./utils/contractHelper";

// ── Styles ──────────────────────────────────────────────────────────
const styles = {
  layout: { minHeight: "100vh", display: "flex", flexDirection: "column" },
  main:   { flex: 1 },

  // Tab navigation
  nav: {
    background: "#13131f",
    borderBottom: "1px solid #1e293b",
    overflowX: "auto",
  },
  navInner: {
    maxWidth: 1200, margin: "0 auto", padding: "0 24px",
    display: "flex", gap: 4,
  },
  tab: (active) => ({
    padding: "14px 18px",
    fontSize: "0.875rem", fontWeight: active ? 600 : 400,
    color: active ? "#a78bfa" : "#64748b",
    cursor: "pointer",
    borderBottom: active ? "2px solid #7c3aed" : "2px solid transparent",
    background: "none", border: "none",
    borderBottomStyle: "solid",
    borderBottomWidth: 2,
    borderBottomColor: active ? "#7c3aed" : "transparent",
    whiteSpace: "nowrap",
    transition: "color .15s",
    userSelect: "none",
  }),

  // Welcome screen
  welcome: {
    maxWidth: 600, margin: "80px auto", padding: "0 24px", textAlign: "center",
  },
  wIcon:  { fontSize: 64, marginBottom: 16 },
  wTitle: { fontSize: "2rem", fontWeight: 700, marginBottom: 12,
            background: "linear-gradient(90deg,#a78bfa,#818cf8)", WebkitBackgroundClip:"text", WebkitTextFillColor:"transparent" },
  wSub:   { color: "#64748b", fontSize: "0.95rem", marginBottom: 32, lineHeight: 1.7 },
  wBtn:   { background: "linear-gradient(135deg,#7c3aed,#4f46e5)", color: "#fff",
            border: "none", borderRadius: 12, padding: "14px 36px",
            fontSize: "1rem", fontWeight: 600, cursor: "pointer" },
  wAuthor:{ marginTop: 24, fontSize: "0.8rem", color: "#334155" },

  // Toast
  toastContainer: { position:"fixed", bottom:24, right:24, zIndex:9999, display:"flex", flexDirection:"column", gap:10 },
  toast: (type) => ({
    padding:"12px 18px", borderRadius:10, fontSize:"0.875rem",
    boxShadow:"0 4px 20px rgba(0,0,0,.5)", animation:"fadeIn .3s ease",
    maxWidth:380, lineHeight:1.4,
    background: type==="error" ? "#450a0a" : type==="success" ? "#14532d" : "#1e1b4b",
    border:`1px solid ${type==="error" ? "#ef4444" : type==="success" ? "#22c55e" : "#818cf8"}`,
    color: type==="error" ? "#fecaca" : type==="success" ? "#bbf7d0" : "#c7d2fe",
  }),

  // Network warning
  netWarn: {
    background: "#451a03", borderBottom: "1px solid #d97706", padding: "10px 24px",
    fontSize: "0.82rem", color: "#fde68a", textAlign: "center",
  },
};

// ── Toast hook ───────────────────────────────────────────────────────
function useToasts() {
  const [toasts, setToasts] = useState([]);
  const addToast = useCallback((msg, type = "info") => {
    const id = Date.now();
    setToasts(t => [...t, { id, msg, type }]);
    setTimeout(() => setToasts(t => t.filter(x => x.id !== id)), 4500);
  }, []);
  return [toasts, addToast];
}

// ── Tabs config ──────────────────────────────────────────────────────
const TABS = [
  { key: "dashboard",  label: "Dashboard"        },
  { key: "register",   label: "Register Product"  },
  { key: "transfer",   label: "Transfer"          },
  { key: "history",    label: "Audit Trail"       },
  { key: "roles",      label: "Manage Roles"      },
];

// ── App ──────────────────────────────────────────────────────────────
export default function App() {
  const [account,  setAccount]  = useState(null);
  const [role,     setRole]     = useState(null);   // numeric role
  const [chainId,  setChainId]  = useState(null);
  const [signer,   setSigner]   = useState(null);
  const [provider, setProvider] = useState(null);
  const [tab,      setTab]      = useState("dashboard");
  const [toasts,   toast]       = useToasts();

  // ── Connect wallet ─────────────────────────────────────────────────
  const handleConnect = useCallback(async () => {
    try {
      const result = await connectWallet();
      setAccount(result.address);
      setChainId(result.chainId);
      setSigner(result.signer);
      setProvider(result.provider);

      // Fetch role
      try {
        const r = await getRoleOf(result.provider, result.address);
        console.log("✅ Role fetched:", r, "for address:", result.address);
        setRole(r);
      } catch (e) {
        console.error("❌ getRole failed:", e);
        setRole(0);
      }
      toast("Wallet connected!", "success");
    } catch (err) {
      toast(parseError(err), "error");
    }
  }, [toast]);

  // ── Auto-connect if already authorised ────────────────────────────
  useEffect(() => {
    if (window.ethereum?.selectedAddress) handleConnect();
  }, [handleConnect]);

  // ── Listen for account / chain changes ───────────────────────────
  useEffect(() => {
    if (!window.ethereum) return;
    const onAccountsChanged = () => handleConnect();
    const onChainChanged    = () => window.location.reload();
    window.ethereum.on("accountsChanged", onAccountsChanged);
    window.ethereum.on("chainChanged",    onChainChanged);
    return () => {
      window.ethereum.removeListener("accountsChanged", onAccountsChanged);
      window.ethereum.removeListener("chainChanged",    onChainChanged);
    };
  }, [handleConnect]);

  // ── Re-fetch role when signer changes ────────────────────────────
  const refreshRole = useCallback(async () => {
    if (!signer || !account) return;
    try {
      let r;
      try { r = await getMyRole(signer); }
      catch { r = await getRoleOf(signer.provider, account); }
      setRole(r);
    } catch (e) { console.error("refreshRole failed:", e); }
  }, [signer, account]);

  // ── Poll role every 8s while connected ───────────────────────────
  useEffect(() => {
    if (!signer) return;
    const id = setInterval(refreshRole, 8000);
    return () => clearInterval(id);
  }, [signer, refreshRole]);

  // ── Page content ─────────────────────────────────────────────────
  const sharedProps = { account, signer, provider, role, chainId, toast };

  const pageMap = {
    dashboard: <Dashboard {...sharedProps} />,
    register:  <RegisterProduct {...sharedProps} />,
    transfer:  <TransferProduct {...sharedProps} />,
    history:   <ProductHistory  {...sharedProps} />,
    roles:     <ManageRoles     {...sharedProps} onRoleRefresh={refreshRole} />,
  };

  const wrongNetwork = chainId && ![31337, 80002].includes(chainId);

  return (
    <div style={styles.layout}>
      {/* Persistent header with "Husnain Ali" */}
      <Header account={account} role={role} chainId={chainId} onConnect={handleConnect} />

      {/* Network warning */}
      {wrongNetwork && (
        <div style={styles.netWarn}>
          ⚠ You are connected to an unsupported network (Chain ID: {chainId}). Please switch to Polygon Amoy.
          <button
            onClick={async () => {
              try {
                await window.ethereum.request({
                  method: "wallet_switchEthereumChain",
                  params: [{ chainId: "0x13882" }],
                });
              } catch (e) {
                if (e.code === 4902) {
                  await window.ethereum.request({
                    method: "wallet_addEthereumChain",
                    params: [{
                      chainId: "0x13882",
                      chainName: "Polygon Amoy",
                      nativeCurrency: { name: "MATIC", symbol: "MATIC", decimals: 18 },
                      rpcUrls: ["https://rpc-amoy.polygon.technology"],
                      blockExplorerUrls: ["https://amoy.polygonscan.com"],
                    }],
                  });
                }
              }
            }}
            style={{ marginLeft: 12, padding: "4px 14px", borderRadius: 6, border: "none",
              background: "#d97706", color: "#fff", cursor: "pointer", fontWeight: 600, fontSize: "0.8rem" }}
          >
            Switch to Amoy
          </button>
        </div>
      )}

      <main style={styles.main}>
        {!account ? (
          /* ── Welcome screen ────────────────────────────────────── */
          <div style={styles.welcome}>
            <div style={styles.wIcon}>⛓</div>
            <h1 style={styles.wTitle}>Supply Chain DApp</h1>
            <p style={styles.wSub}>
              A decentralized supply chain management system built on <b>Polygon</b>.
              Track products from manufacturer to customer with full on-chain
              transparency and tamper-proof audit trails.
            </p>
            <button style={styles.wBtn} onClick={handleConnect}>
              Connect MetaMask
            </button>
            <p style={styles.wAuthor}>Developed by <b>Husnain Ali</b></p>
          </div>
        ) : (
          <>
            {/* ── Tab bar ─────────────────────────────────────────── */}
            <nav style={styles.nav}>
              <div style={styles.navInner}>
                {TABS.map(t => (
                  <button
                    key={t.key}
                    style={styles.tab(tab === t.key)}
                    onClick={() => setTab(t.key)}
                  >
                    {t.label}
                  </button>
                ))}
              </div>
            </nav>

            {/* ── Active page ──────────────────────────────────────── */}
            {pageMap[tab]}
          </>
        )}
      </main>

      {/* ── Footer ─────────────────────────────────────────────────── */}
      <footer style={{
        textAlign:"center", padding:"20px", fontSize:"0.78rem",
        color:"#334155", borderTop:"1px solid #1e293b",
      }}>
        Supply Chain Management DApp — <b>Husnain Ali</b> — Polygon Network
      </footer>

      {/* ── Toasts ─────────────────────────────────────────────────── */}
      <div style={styles.toastContainer}>
        {toasts.map(t => (
          <div key={t.id} style={styles.toast(t.type)}>{t.msg}</div>
        ))}
      </div>
    </div>
  );
}
