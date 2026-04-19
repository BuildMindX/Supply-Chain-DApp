# Supply Chain DApp — Backend

Smart contract and deployment scripts for the Husnain Ali Supply Chain DApp, built with Hardhat and deployed on Polygon Amoy testnet.

## Author
**Husnain Ali**

## Contract
| Field | Value |
|---|---|
| Contract | `HusnainAli_SupplyChain.sol` |
| Network | Polygon Amoy (Chain ID: 80002) |
| Address | `0xDB68C1ca67a46fCfE483deEDC2eBbbc865Cd5748` |
| Deployer | `0xc2A6DBa21a3625146B44AADb6a6A74a0A48bb7Bf` |
| Deployed | 2026-04-19 |
| Explorer | [View on PolygonScan](https://amoy.polygonscan.com/address/0xDB68C1ca67a46fCfE483deEDC2eBbbc865Cd5748) |

## Roles
| Role | Description |
|---|---|
| Manufacturer | Creates and registers products |
| Distributor | Receives from manufacturer, ships to retailers |
| Retailer | Receives from distributor, sells to customers |
| Customer | Final recipient |

## Product Statuses
`Manufactured → In Transit → At Retailer → Delivered`

## Contract Functions
| Function | Access | Description |
|---|---|---|
| `registerProduct(name, description)` | Manufacturer | Register a new product |
| `transferToDistributor(id, address)` | Manufacturer | Transfer to distributor |
| `transferToRetailer(id, address)` | Distributor | Transfer to retailer |
| `deliverToCustomer(id, address)` | Retailer | Mark as delivered |
| `assignRole(address, role)` | Admin | Assign a role |
| `revokeRole(address)` | Admin | Revoke a role |
| `getProduct(id)` | Public | Get product details |
| `getProductHistory(id)` | Public | Get full audit trail |
| `getRole(address)` | Public | Get role of an address |

## Setup

### Prerequisites
- Node.js v18+
- MetaMask wallet
- Alchemy account (for Amoy RPC)

### Install
```bash
npm install
```

### Environment Variables
Create a `.env` file:
```env
PRIVATE_KEY=your_wallet_private_key_without_0x
AMOY_RPC_URL=https://polygon-amoy.g.alchemy.com/v2/YOUR_KEY
POLYGONSCAN_API_KEY=your_polygonscan_api_key
```

### Compile
```bash
npx hardhat compile
```

### Run Tests
```bash
npx hardhat test
```

### Deploy

**Local (Hardhat node):**
```bash
npx hardhat node
npx hardhat run scripts/deploy.js --network localhost
```

**Polygon Amoy testnet:**
```bash
npx hardhat run scripts/deploy.js --network amoy
```

### Verify Contract
```bash
npx hardhat verify --network amoy 0xDB68C1ca67a46fCfE483deEDC2eBbbc865Cd5748
```

## Get Testnet MATIC
Visit [faucet.polygon.technology](https://faucet.polygon.technology), select Amoy, paste your wallet address.

## Project Structure
```
contracts/          Smart contract source
scripts/deploy.js   Deployment script
test/               26 unit tests
deployments/        Saved deployment info per network
hardhat.config.js   Hardhat configuration
```
