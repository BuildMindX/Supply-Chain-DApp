/**
 * Header.js
 * Persistent top navigation – displays "Husnain Ali" on every page
 * Author: Husnain Ali
 */

import React from "react";
import { ROLE_NAMES, ROLE_COLORS, SUPPORTED_CHAINS } from "../utils/contractHelper";

const styles = {
  header: {
    background: "linear-gradient(135deg, #1a1a2e 0%, #16213e 100%)",
    borderBottom: "1px solid rgba(124,58,237,.3)",
    padding: "0 24px",
    position: "sticky",
    top: 0,
    zIndex: 100,
    boxShadow: "0 2px 20px rgba(0,0,0,.4)",
  },
  inner: {
    maxWidth: 1200,
    margin: "0 auto",
    display: "flex",
    alignItems: "center",
    justifyContent: "space-between",
    height: 64,
    gap: 16,
  },
  brand: {
    display: "flex",
    alignItems: "center",
    gap: 12,
    textDecoration: "none",
  },
  logo: {
    width: 36, height: 36,
    background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
    borderRadius: 10,
    display: "flex", alignItems: "center", justifyContent: "center",
    fontSize: 18, fontWeight: 700, color: "#fff",
    flexShrink: 0,
  },
  brandText: {
    display: "flex", flexDirection: "column",
    lineHeight: 1.2,
  },
  brandTitle: {
    fontSize: "1rem", fontWeight: 700,
    background: "linear-gradient(90deg, #a78bfa, #818cf8)",
    WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent",
  },
  brandSub: {
    fontSize: "0.7rem", color: "#64748b", fontWeight: 500,
  },
  walletArea: {
    display: "flex", alignItems: "center", gap: 12, flexWrap: "wrap",
    justifyContent: "flex-end",
  },
  badge: (color) => ({
    padding: "3px 10px",
    borderRadius: 99,
    fontSize: "0.72rem",
    fontWeight: 600,
    border: `1px solid ${color}40`,
    background: `${color}15`,
    color: color,
    whiteSpace: "nowrap",
  }),
  networkBadge: {
    padding: "3px 10px",
    borderRadius: 99,
    fontSize: "0.72rem",
    fontWeight: 600,
    border: "1px solid #334155",
    background: "#1e293b",
    color: "#94a3b8",
    whiteSpace: "nowrap",
  },
  address: {
    fontSize: "0.78rem", color: "#94a3b8",
    background: "#1e293b", border: "1px solid #334155",
    borderRadius: 8, padding: "5px 12px",
    fontFamily: "monospace", cursor: "pointer",
    whiteSpace: "nowrap",
  },
  connectBtn: {
    background: "linear-gradient(135deg, #7c3aed, #4f46e5)",
    color: "#fff", border: "none", borderRadius: 8,
    padding: "8px 18px", fontSize: "0.85rem", fontWeight: 600,
    cursor: "pointer", transition: "opacity .2s",
    whiteSpace: "nowrap",
  },
  switchBtn: {
    background: "transparent",
    color: "#64748b", border: "1px solid #334155", borderRadius: 8,
    padding: "5px 10px", fontSize: "0.75rem", fontWeight: 500,
    cursor: "pointer", whiteSpace: "nowrap",
  },
};

function shortAddr(addr) {
  return addr ? `${addr.slice(0, 6)}…${addr.slice(-4)}` : "";
}

export default function Header({ account, role, chainId, onConnect }) {
  const roleName    = ROLE_NAMES[role ?? 0];
  const roleColor   = ROLE_COLORS[roleName];
  const networkInfo = SUPPORTED_CHAINS[chainId];

  const copyAddress = () => {
    if (account) navigator.clipboard.writeText(account);
  };

  const switchAccount = async () => {
    await window.ethereum.request({
      method: "wallet_requestPermissions",
      params: [{ eth_accounts: {} }],
    });
  };

  return (
    <header style={styles.header}>
      <div style={styles.inner}>
        {/* Brand */}
        <div style={styles.brand}>
          <div style={styles.logo}>⛓</div>
          <div style={styles.brandText}>
            <span style={styles.brandTitle}>Supply Chain DApp</span>
            <span style={styles.brandSub}>by Husnain Ali</span>
          </div>
        </div>

        {/* Wallet area */}
        <div style={styles.walletArea}>
          {chainId && (
            <span style={styles.networkBadge}>
              {networkInfo?.name ?? `Chain ${chainId}`}
            </span>
          )}

          {account ? (
            <>
              <span style={styles.badge(roleColor)}>{roleName}</span>
              <span style={styles.address} title={account} onClick={copyAddress}>
                {shortAddr(account)}
              </span>
              <button style={styles.switchBtn} onClick={switchAccount} title="Switch MetaMask account">
                Switch Account
              </button>
            </>
          ) : (
            <button style={styles.connectBtn} onClick={onConnect}>
              Connect Wallet
            </button>
          )}
        </div>
      </div>
    </header>
  );
}
