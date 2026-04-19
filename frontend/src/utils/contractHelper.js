/**
 * contractHelper.js
 * Ethers.js utilities for HusnainAli_SupplyChain
 * Author: Husnain Ali
 */

import { ethers } from "ethers";

// ── ABI (keep in sync with compiled artifact) ─────────────────────────
// This file is also auto-updated by scripts/deploy.js after deployment.
let cachedAbi = null;

async function getAbi() {
  if (cachedAbi) return cachedAbi;
  try {
    const mod  = await import("../abis/HusnainAli_SupplyChain.json");
    cachedAbi  = mod.default.abi;
    return cachedAbi;
  } catch {
    console.warn("ABI file not found – run `npx hardhat compile` then `deploy`");
    return [];
  }
}

// ── Constants ─────────────────────────────────────────────────────────
export const ROLE_NAMES   = ["None", "Manufacturer", "Distributor", "Retailer", "Customer"];
export const STATUS_NAMES = ["Manufactured", "In Transit", "At Retailer", "Delivered"];

export const STATUS_COLORS = {
  Manufactured: "#f59e0b",
  "In Transit": "#3b82f6",
  "At Retailer": "#8b5cf6",
  Delivered:    "#22c55e",
};

export const ROLE_COLORS = {
  None:         "#6b7280",
  Manufacturer: "#f59e0b",
  Distributor:  "#3b82f6",
  Retailer:     "#8b5cf6",
  Customer:     "#22c55e",
};

// ── Network helpers ───────────────────────────────────────────────────
export const SUPPORTED_CHAINS = {
  31337:  { name: "Localhost",       symbol: "ETH"  },
  80001:  { name: "Polygon Mumbai",  symbol: "MATIC" },
  80002:  { name: "Polygon Amoy",    symbol: "MATIC" },
};

const AMOY_CONTRACT = "0xDB68C1ca67a46fCfE483deEDC2eBbbc865Cd5748";
const AMOY_RPC      = "https://polygon-amoy.g.alchemy.com/v2/1Bzkrne1rmzWoo7yylU8U";

export function getContractAddress() {
  localStorage.removeItem("contractAddress");
  return AMOY_CONTRACT;
}

// ── Provider / Signer ─────────────────────────────────────────────────
export async function getProvider() {
  if (!window.ethereum) throw new Error("MetaMask not detected. Please install MetaMask.");
  return new ethers.BrowserProvider(window.ethereum);
}

export async function getSigner() {
  const provider = await getProvider();
  return provider.getSigner();
}

// ── Contract factory ──────────────────────────────────────────────────
export async function getContract(signerOrProvider) {
  const addr = getContractAddress();
  if (!addr) throw new Error("Contract address not set. Deploy the contract first.");
  const abi  = await getAbi();
  return new ethers.Contract(addr, abi, signerOrProvider);
}

// ── Connect wallet ────────────────────────────────────────────────────
export async function connectWallet() {
  const provider = await getProvider();
  await provider.send("eth_requestAccounts", []);
  const signer  = await provider.getSigner();
  const address = await signer.getAddress();
  const network = await provider.getNetwork();
  return { address, chainId: Number(network.chainId), signer, provider };
}

// ── Role queries ──────────────────────────────────────────────────────
export async function getMyRole(signerOrAddress) {
  // Use address-based lookup via Alchemy for reliability
  const address = typeof signerOrAddress === "string"
    ? signerOrAddress
    : await signerOrAddress.getAddress();
  return getRoleOf(null, address);
}

export async function getRoleOf(provider, address) {
  const rpcUrl = AMOY_RPC;
  const contractAddr = getContractAddress();
  console.log("getRoleOf → contractAddr:", contractAddr, "rpcUrl:", rpcUrl, "address:", address);
  const readProvider = rpcUrl
    ? new ethers.JsonRpcProvider(rpcUrl)
    : provider;
  const contract = await getContract(readProvider);
  const roleNum  = await contract.getRole(address);
  console.log("getRoleOf → roleNum:", Number(roleNum));
  return Number(roleNum);
}

// ── Product queries ───────────────────────────────────────────────────
export async function getProduct(provider, productId) {
  const contract = await getContract(provider);
  const p        = await contract.getProduct(productId);
  return parseProduct(p);
}

export async function getProductHistory(provider, productId) {
  const contract = await getContract(provider);
  const history  = await contract.getProductHistory(productId);
  return history.map(h => ({
    from:      h.from,
    to:        h.to,
    status:    STATUS_NAMES[Number(h.status)],
    timestamp: new Date(Number(h.timestamp) * 1000).toLocaleString(),
    note:      h.note,
  }));
}

export async function getTotalProducts(provider) {
  const contract = await getContract(provider);
  return Number(await contract.getTotalProducts());
}

export async function getProductsByOwner(provider, owner) {
  const contract = await getContract(provider);
  const ids      = await contract.getProductsByOwner(owner);
  return ids.map(id => Number(id));
}

function parseProduct(p) {
  return {
    id:           Number(p.id),
    name:         p.name,
    description:  p.description,
    currentOwner: p.currentOwner,
    status:       STATUS_NAMES[Number(p.status)],
    statusNum:    Number(p.status),
    createdAt:    new Date(Number(p.createdAt) * 1000).toLocaleString(),
    exists:       p.exists,
  };
}

// ── Write functions ───────────────────────────────────────────────────
const GAS_OPTS = { maxFeePerGas: ethers.parseUnits("200", "gwei"), maxPriorityFeePerGas: ethers.parseUnits("30", "gwei") };

export async function registerProduct(signer, name, description) {
  const contract = await getContract(signer);
  const tx       = await contract.registerProduct(name, description, GAS_OPTS);
  const receipt  = await tx.wait();
  const event    = receipt.logs
    .map(log => { try { return contract.interface.parseLog(log); } catch { return null; } })
    .find(e => e && e.name === "ProductRegistered");
  return { txHash: receipt.hash, productId: event ? Number(event.args.productId) : null };
}

export async function assignRole(signer, address, roleNum) {
  const contract = await getContract(signer);
  const tx       = await contract.assignRole(address, roleNum, GAS_OPTS);
  const receipt  = await tx.wait();
  return { txHash: receipt.hash };
}

export async function revokeRole(signer, address) {
  const contract = await getContract(signer);
  const tx       = await contract.revokeRole(address, GAS_OPTS);
  const receipt  = await tx.wait();
  return { txHash: receipt.hash };
}

export async function transferToDistributor(signer, productId, distributorAddress) {
  const contract = await getContract(signer);
  const tx       = await contract.transferToDistributor(productId, distributorAddress, GAS_OPTS);
  const receipt  = await tx.wait();
  return { txHash: receipt.hash };
}

export async function transferToRetailer(signer, productId, retailerAddress) {
  const contract = await getContract(signer);
  const tx       = await contract.transferToRetailer(productId, retailerAddress, GAS_OPTS);
  const receipt  = await tx.wait();
  return { txHash: receipt.hash };
}

export async function deliverToCustomer(signer, productId, customerAddress) {
  const contract = await getContract(signer);
  const tx       = await contract.deliverToCustomer(productId, customerAddress, GAS_OPTS);
  const receipt  = await tx.wait();
  return { txHash: receipt.hash };
}

// ── Error parser ──────────────────────────────────────────────────────
export function parseError(err) {
  if (err?.reason)           return err.reason;
  if (err?.message) {
    const match = err.message.match(/reason="([^"]+)"/);
    if (match) return match[1];
    if (err.message.includes("user rejected")) return "Transaction cancelled by user.";
    return err.message.slice(0, 120);
  }
  return "An unknown error occurred.";
}
