/**
 * Test Suite – HusnainAli_SupplyChain
 * Author: Husnain Ali
 *
 * Run: npx hardhat test
 */

const { expect }         = require("chai");
const { ethers }         = require("hardhat");
const { loadFixture }    = require("@nomicfoundation/hardhat-toolbox/network-helpers");

// ── Role / Status constants (mirror the Solidity enums) ──────────────
const Role   = { None: 0, Manufacturer: 1, Distributor: 2, Retailer: 3, Customer: 4 };
const Status = { Manufactured: 0, InTransit: 1, AtRetailer: 2, Delivered: 3 };

// ── Shared fixture ────────────────────────────────────────────────────
async function deployFixture() {
  const [admin, manufacturer, distributor, retailer, customer, stranger] =
    await ethers.getSigners();

  const SupplyChain = await ethers.getContractFactory("HusnainAli_SupplyChain");
  const contract    = await SupplyChain.deploy();

  // Deployer (admin) already has Manufacturer role – assign others
  await contract.assignRole(distributor.address, Role.Distributor);
  await contract.assignRole(retailer.address,    Role.Retailer);
  await contract.assignRole(customer.address,    Role.Customer);

  return { contract, admin, manufacturer: admin, distributor, retailer, customer, stranger };
}

// ─────────────────────────────────────────────────────────────────────
describe("HusnainAli_SupplyChain", function () {

  // ── Deployment ──────────────────────────────────────────────────────
  describe("Deployment", function () {
    it("sets the deployer as admin", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      expect(await contract.admin()).to.equal(admin.address);
    });

    it("assigns Manufacturer role to deployer", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      expect(await contract.getRole(admin.address)).to.equal(Role.Manufacturer);
    });

    it("initialises productCount to 0", async function () {
      const { contract } = await loadFixture(deployFixture);
      expect(await contract.productCount()).to.equal(0);
    });
  });

  // ── Role Management ─────────────────────────────────────────────────
  describe("Role Management", function () {
    it("admin can assign any role", async function () {
      const { contract, distributor } = await loadFixture(deployFixture);
      expect(await contract.getRole(distributor.address)).to.equal(Role.Distributor);
    });

    it("emits RoleAssigned event on assignment", async function () {
      const { contract, stranger } = await loadFixture(deployFixture);
      await expect(contract.assignRole(stranger.address, Role.Customer))
        .to.emit(contract, "RoleAssigned")
        .withArgs(stranger.address, Role.Customer);
    });

    it("non-admin cannot assign roles", async function () {
      const { contract, stranger, distributor } = await loadFixture(deployFixture);
      await expect(
        contract.connect(stranger).assignRole(distributor.address, Role.Retailer)
      ).to.be.revertedWith("SupplyChain: caller is not admin");
    });

    it("admin can revoke a role", async function () {
      const { contract, distributor } = await loadFixture(deployFixture);
      await contract.revokeRole(distributor.address);
      expect(await contract.getRole(distributor.address)).to.equal(Role.None);
    });

    it("admin cannot revoke their own role", async function () {
      const { contract, admin } = await loadFixture(deployFixture);
      await expect(contract.revokeRole(admin.address)).to.be.revertedWith(
        "SupplyChain: cannot revoke admin role"
      );
    });
  });

  // ── Product Registration ────────────────────────────────────────────
  describe("Product Registration", function () {
    it("manufacturer can register a product", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await expect(
        contract.connect(manufacturer).registerProduct("Laptop", "High-end laptop, batch #001")
      ).to.emit(contract, "ProductRegistered");

      expect(await contract.productCount()).to.equal(1);
    });

    it("product has correct initial state", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await contract.connect(manufacturer).registerProduct("Laptop", "Batch 001");

      const product = await contract.getProduct(1);
      expect(product.id).to.equal(1);
      expect(product.name).to.equal("Laptop");
      expect(product.description).to.equal("Batch 001");
      expect(product.currentOwner).to.equal(manufacturer.address);
      expect(product.status).to.equal(Status.Manufactured);
      expect(product.exists).to.be.true;
    });

    it("non-manufacturer cannot register products", async function () {
      const { contract, distributor } = await loadFixture(deployFixture);
      await expect(
        contract.connect(distributor).registerProduct("Phone", "Test")
      ).to.be.revertedWith("SupplyChain: caller does not have required role");
    });

    it("reverts on empty product name", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await expect(
        contract.connect(manufacturer).registerProduct("", "description")
      ).to.be.revertedWith("SupplyChain: name cannot be empty");
    });

    it("increments productCount for each registration", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await contract.connect(manufacturer).registerProduct("P1", "d1");
      await contract.connect(manufacturer).registerProduct("P2", "d2");
      await contract.connect(manufacturer).registerProduct("P3", "d3");
      expect(await contract.productCount()).to.equal(3);
    });
  });

  // ── Supply Chain Transfers ──────────────────────────────────────────
  describe("Supply Chain Transfers", function () {

    async function productFixture() {
      const base = await deployFixture();
      await base.contract.connect(base.manufacturer).registerProduct("Tablet", "Batch A");
      return { ...base, productId: 1 };
    }

    // Manufacturer → Distributor
    describe("transferToDistributor", function () {
      it("manufacturer transfers to distributor", async function () {
        const { contract, manufacturer, distributor, productId } =
          await loadFixture(productFixture);

        await contract.connect(manufacturer).transferToDistributor(productId, distributor.address);

        const p = await contract.getProduct(productId);
        expect(p.currentOwner).to.equal(distributor.address);
        expect(p.status).to.equal(Status.InTransit);
      });

      it("emits OwnershipTransferred event", async function () {
        const { contract, manufacturer, distributor, productId } =
          await loadFixture(productFixture);

        await expect(
          contract.connect(manufacturer).transferToDistributor(productId, distributor.address)
        )
          .to.emit(contract, "OwnershipTransferred")
          .withArgs(productId, manufacturer.address, distributor.address, Status.InTransit, await ethers.provider.getBlock("latest").then(b => b.timestamp + 1));
      });

      it("reverts if target is not a distributor", async function () {
        const { contract, manufacturer, retailer, productId } =
          await loadFixture(productFixture);

        await expect(
          contract.connect(manufacturer).transferToDistributor(productId, retailer.address)
        ).to.be.revertedWith("SupplyChain: target is not a distributor");
      });

      it("reverts if product status is not Manufactured", async function () {
        const { contract, manufacturer, distributor, productId } =
          await loadFixture(productFixture);

        await contract.connect(manufacturer).transferToDistributor(productId, distributor.address);

        // Try to transfer again
        const [, , dist2] = await ethers.getSigners();
        await contract.assignRole(dist2.address, Role.Distributor);

        await expect(
          contract.connect(manufacturer).transferToDistributor(productId, dist2.address)
        ).to.be.revertedWith("SupplyChain: caller is not the product owner");
      });
    });

    // Distributor → Retailer
    describe("transferToRetailer", function () {
      async function inTransitFixture() {
        const base = await loadFixture(productFixture);
        await base.contract.connect(base.manufacturer)
          .transferToDistributor(base.productId, base.distributor.address);
        return base;
      }

      it("distributor transfers to retailer", async function () {
        const { contract, distributor, retailer, productId } =
          await loadFixture(inTransitFixture);

        await contract.connect(distributor).transferToRetailer(productId, retailer.address);

        const p = await contract.getProduct(productId);
        expect(p.currentOwner).to.equal(retailer.address);
        expect(p.status).to.equal(Status.AtRetailer);
      });

      it("reverts if target is not a retailer", async function () {
        const { contract, distributor, customer, productId } =
          await loadFixture(inTransitFixture);

        await expect(
          contract.connect(distributor).transferToRetailer(productId, customer.address)
        ).to.be.revertedWith("SupplyChain: target is not a retailer");
      });
    });

    // Retailer → Customer
    describe("deliverToCustomer", function () {
      async function atRetailerFixture() {
        const base = await loadFixture(productFixture);
        await base.contract.connect(base.manufacturer)
          .transferToDistributor(base.productId, base.distributor.address);
        await base.contract.connect(base.distributor)
          .transferToRetailer(base.productId, base.retailer.address);
        return base;
      }

      it("retailer delivers to customer", async function () {
        const { contract, retailer, customer, productId } =
          await loadFixture(atRetailerFixture);

        await contract.connect(retailer).deliverToCustomer(productId, customer.address);

        const p = await contract.getProduct(productId);
        expect(p.currentOwner).to.equal(customer.address);
        expect(p.status).to.equal(Status.Delivered);
      });

      it("reverts if target is not a customer", async function () {
        const { contract, retailer, distributor, productId } =
          await loadFixture(atRetailerFixture);

        await expect(
          contract.connect(retailer).deliverToCustomer(productId, distributor.address)
        ).to.be.revertedWith("SupplyChain: target is not a customer");
      });
    });
  });

  // ── Audit Trail / History ───────────────────────────────────────────
  describe("Product History", function () {
    it("records 4 history entries for a full lifecycle", async function () {
      const { contract, manufacturer, distributor, retailer, customer } =
        await loadFixture(deployFixture);

      await contract.connect(manufacturer).registerProduct("Watch", "Batch B");

      await contract.connect(manufacturer).transferToDistributor(1, distributor.address);
      await contract.connect(distributor).transferToRetailer(1, retailer.address);
      await contract.connect(retailer).deliverToCustomer(1, customer.address);

      const history = await contract.getProductHistory(1);
      expect(history.length).to.equal(4);
    });

    it("first record has zero address as sender", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await contract.connect(manufacturer).registerProduct("Mic", "Batch C");

      const history = await contract.getProductHistory(1);
      expect(history[0].from).to.equal(ethers.ZeroAddress);
    });

    it("reverts getProductHistory for non-existent product", async function () {
      const { contract } = await loadFixture(deployFixture);
      await expect(contract.getProductHistory(999)).to.be.revertedWith(
        "SupplyChain: product does not exist"
      );
    });
  });

  // ── getProductsByOwner ──────────────────────────────────────────────
  describe("getProductsByOwner", function () {
    it("returns correct product IDs for manufacturer", async function () {
      const { contract, manufacturer } = await loadFixture(deployFixture);
      await contract.connect(manufacturer).registerProduct("A", "d");
      await contract.connect(manufacturer).registerProduct("B", "d");

      const ids = await contract.getProductsByOwner(manufacturer.address);
      expect(ids.length).to.equal(2);
      expect(ids[0]).to.equal(1n);
      expect(ids[1]).to.equal(2n);
    });

    it("returns empty array when no products owned", async function () {
      const { contract, customer } = await loadFixture(deployFixture);
      const ids = await contract.getProductsByOwner(customer.address);
      expect(ids.length).to.equal(0);
    });
  });
});
