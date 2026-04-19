/**
 * Deployment Script – HusnainAli_SupplyChain
 * Author: Husnain Ali
 *
 * Usage:
 *   Local:  npx hardhat run scripts/deploy.js --network localhost
 *   Amoy:   npx hardhat run scripts/deploy.js --network amoy
 *   Mumbai: npx hardhat run scripts/deploy.js --network mumbai
 */

const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  console.log("═══════════════════════════════════════════════════════════");
  console.log("  HusnainAli_SupplyChain – Deployment Script");
  console.log("═══════════════════════════════════════════════════════════");

  // ── Signer info ─────────────────────────────────────────────────────
  const [deployer] = await ethers.getSigners();
  const balance    = await ethers.provider.getBalance(deployer.address);

  console.log(`\nNetwork     : ${network.name}`);
  console.log(`Deployer    : ${deployer.address}`);
  console.log(`Balance     : ${ethers.formatEther(balance)} MATIC`);

  if (ethers.formatEther(balance) === "0.0") {
    console.warn("\n⚠  Deployer balance is 0. Make sure you have testnet MATIC.");
    console.warn("   Get Amoy MATIC from: https://faucet.polygon.technology");
  }

  // ── Deploy ──────────────────────────────────────────────────────────
  console.log("\nDeploying HusnainAli_SupplyChain...");
  const SupplyChain = await ethers.getContractFactory("HusnainAli_SupplyChain");
  const contract    = await SupplyChain.deploy();

  await contract.waitForDeployment();

  const contractAddress = await contract.getAddress();
  const deployTx        = contract.deploymentTransaction();

  console.log("\n✓  Contract deployed successfully!");
  console.log(`   Address     : ${contractAddress}`);
  console.log(`   Tx Hash     : ${deployTx.hash}`);
  console.log(`   Block       : ${deployTx.blockNumber ?? "pending"}`);

  // ── Network-specific explorer links ─────────────────────────────────
  const explorers = {
    amoy:    `https://amoy.polygonscan.com/address/${contractAddress}`,
    mumbai:  `https://mumbai.polygonscan.com/address/${contractAddress}`,
    polygon: `https://polygonscan.com/address/${contractAddress}`,
  };
  if (explorers[network.name]) {
    console.log(`\n   Explorer    : ${explorers[network.name]}`);
    console.log(`   Tx Explorer : ${explorers[network.name].replace("/address/", "/tx/").replace(contractAddress, deployTx.hash)}`);
  }

  // ── Persist deployment info ──────────────────────────────────────────
  const deploymentInfo = {
    network:         network.name,
    contractAddress,
    deployerAddress: deployer.address,
    txHash:          deployTx.hash,
    deployedAt:      new Date().toISOString(),
  };

  const outDir = path.join(__dirname, "..", "deployments");
  if (!fs.existsSync(outDir)) fs.mkdirSync(outDir, { recursive: true });

  const outFile = path.join(outDir, `${network.name}.json`);
  fs.writeFileSync(outFile, JSON.stringify(deploymentInfo, null, 2));
  console.log(`\n   Deployment info saved → deployments/${network.name}.json`);

  // ── Copy ABI to frontend ─────────────────────────────────────────────
  const artifactPath = path.join(
    __dirname, "..",
    "artifacts", "contracts", "husnainali_supplychain.sol",
    "HusnainAli_SupplyChain.json"
  );

  const frontendAbiDir = path.join(__dirname, "..", "frontend", "src", "abis");
  if (!fs.existsSync(frontendAbiDir)) fs.mkdirSync(frontendAbiDir, { recursive: true });

  if (fs.existsSync(artifactPath)) {
    const artifact = JSON.parse(fs.readFileSync(artifactPath, "utf8"));
    const abiOut   = { abi: artifact.abi, contractAddress };
    fs.writeFileSync(
      path.join(frontendAbiDir, "HusnainAli_SupplyChain.json"),
      JSON.stringify(abiOut, null, 2)
    );
    console.log("   ABI copied  → frontend/src/abis/HusnainAli_SupplyChain.json");
  }

  // ── Update frontend .env ──────────────────────────────────────────────
  const frontendEnvPath = path.join(__dirname, "..", "frontend", ".env");
  const envContent = `REACT_APP_CONTRACT_ADDRESS=${contractAddress}\nREACT_APP_NETWORK=${network.name}\n`;
  fs.writeFileSync(frontendEnvPath, envContent);
  console.log("   .env updated → frontend/.env");

  console.log("\n═══════════════════════════════════════════════════════════");
  console.log("  Deployment complete. Next steps:");
  console.log("  1. cd frontend && npm install && npm start");
  if (network.name !== "localhost") {
    console.log(`  2. Verify: npx hardhat verify --network ${network.name} ${contractAddress}`);
  }
  console.log("═══════════════════════════════════════════════════════════\n");
}

main()
  .then(() => process.exit(0))
  .catch((err) => {
    console.error("\n✗  Deployment failed:", err.message);
    process.exit(1);
  });
