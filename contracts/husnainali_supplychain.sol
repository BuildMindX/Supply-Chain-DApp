// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

/**
 * @title HusnainAli_SupplyChain
 * @author Husnain Ali
 * @notice Supply Chain Management Smart Contract on Polygon Network
 * @dev Tracks product movement: Manufacturer → Distributor → Retailer → Customer
 *
 * Assignment: Supply Chain Management DApp using Polygon and Hardhat
 * Student:    Husnain Ali
 */
contract HusnainAli_SupplyChain {
    // ─────────────────────────────────────────────────────────────────
    //  Enumerations
    // ─────────────────────────────────────────────────────────────────

    /// @notice Roles that participants in the supply chain can hold
    enum Role {
        None,           // 0 – unregistered address
        Manufacturer,   // 1 – creates products
        Distributor,    // 2 – transports products from manufacturer to retailer
        Retailer,       // 3 – sells products to end consumers
        Customer        // 4 – final recipient of a product
    }

    /// @notice Lifecycle status of a product
    enum Status {
        Manufactured,   // 0 – freshly created by manufacturer
        InTransit,      // 1 – moving through the supply chain
        AtRetailer,     // 2 – received by retailer, available for sale
        Delivered       // 3 – in the hands of the final customer
    }

    // ─────────────────────────────────────────────────────────────────
    //  Data Structures
    // ─────────────────────────────────────────────────────────────────

    /// @notice Core product record stored on-chain
    struct Product {
        uint256 id;
        string  name;
        string  description;
        address currentOwner;
        Status  status;
        uint256 createdAt;
        bool    exists;
    }

    /// @notice One entry in a product's immutable audit trail
    struct HistoryRecord {
        address from;
        address to;
        Status  status;
        uint256 timestamp;
        string  note;
    }

    // ─────────────────────────────────────────────────────────────────
    //  State Variables
    // ─────────────────────────────────────────────────────────────────

    address public admin;
    uint256 public productCount;

    /// @dev address → Role mapping for all participants
    mapping(address => Role) public roles;

    /// @dev productId → Product
    mapping(uint256 => Product) public products;

    /// @dev productId → ordered history of ownership/status changes
    mapping(uint256 => HistoryRecord[]) private productHistory;

    // ─────────────────────────────────────────────────────────────────
    //  Events
    // ─────────────────────────────────────────────────────────────────

    event RoleAssigned(address indexed account, Role role);
    event RoleRevoked(address indexed account);
    event ProductRegistered(
        uint256 indexed productId,
        string  name,
        address indexed manufacturer,
        uint256 timestamp
    );
    event OwnershipTransferred(
        uint256 indexed productId,
        address indexed from,
        address indexed to,
        Status  newStatus,
        uint256 timestamp
    );

    // ─────────────────────────────────────────────────────────────────
    //  Modifiers
    // ─────────────────────────────────────────────────────────────────

    modifier onlyAdmin() {
        require(msg.sender == admin, "SupplyChain: caller is not admin");
        _;
    }

    modifier onlyRole(Role _role) {
        require(roles[msg.sender] == _role, "SupplyChain: caller does not have required role");
        _;
    }

    modifier productExists(uint256 _id) {
        require(products[_id].exists, "SupplyChain: product does not exist");
        _;
    }

    modifier onlyOwnerOf(uint256 _id) {
        require(products[_id].currentOwner == msg.sender, "SupplyChain: caller is not the product owner");
        _;
    }

    // ─────────────────────────────────────────────────────────────────
    //  Constructor
    // ─────────────────────────────────────────────────────────────────

    constructor() {
        admin = msg.sender;
        // Deployer starts as Manufacturer so they can register products immediately
        roles[msg.sender] = Role.Manufacturer;
        emit RoleAssigned(msg.sender, Role.Manufacturer);
    }

    // ─────────────────────────────────────────────────────────────────
    //  Admin: Role Management
    // ─────────────────────────────────────────────────────────────────

    /**
     * @notice Assign a role to an address (admin only)
     * @param _account  The wallet address to assign the role to
     * @param _role     The role to assign (1=Manufacturer, 2=Distributor, 3=Retailer, 4=Customer)
     */
    function assignRole(address _account, Role _role) external onlyAdmin {
        require(_account != address(0), "SupplyChain: zero address");
        require(_role != Role.None, "SupplyChain: cannot assign None role");
        roles[_account] = _role;
        emit RoleAssigned(_account, _role);
    }

    /**
     * @notice Remove a role from an address (admin only)
     * @param _account  The wallet address to revoke role from
     */
    function revokeRole(address _account) external onlyAdmin {
        require(_account != admin, "SupplyChain: cannot revoke admin role");
        roles[_account] = Role.None;
        emit RoleRevoked(_account);
    }

    // ─────────────────────────────────────────────────────────────────
    //  Manufacturer: Product Registration
    // ─────────────────────────────────────────────────────────────────

    /**
     * @notice Register a new product on the blockchain (Manufacturer only)
     * @param _name         Human-readable product name
     * @param _description  Product description / batch info
     * @return newId        The unique product ID assigned on-chain
     */
    function registerProduct(string calldata _name, string calldata _description)
        external
        onlyRole(Role.Manufacturer)
        returns (uint256 newId)
    {
        require(bytes(_name).length > 0, "SupplyChain: name cannot be empty");

        productCount++;
        newId = productCount;

        products[newId] = Product({
            id:           newId,
            name:         _name,
            description:  _description,
            currentOwner: msg.sender,
            status:       Status.Manufactured,
            createdAt:    block.timestamp,
            exists:       true
        });

        productHistory[newId].push(HistoryRecord({
            from:      address(0),
            to:        msg.sender,
            status:    Status.Manufactured,
            timestamp: block.timestamp,
            note:      "Product manufactured and registered on blockchain"
        }));

        emit ProductRegistered(newId, _name, msg.sender, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────
    //  Ownership Transfers (role-gated)
    // ─────────────────────────────────────────────────────────────────

    /**
     * @notice Manufacturer transfers product to a Distributor
     * @param _productId    ID of the product to transfer
     * @param _distributor  Address of a registered Distributor
     */
    function transferToDistributor(uint256 _productId, address _distributor)
        external
        productExists(_productId)
        onlyOwnerOf(_productId)
        onlyRole(Role.Manufacturer)
    {
        require(roles[_distributor] == Role.Distributor, "SupplyChain: target is not a distributor");
        require(
            products[_productId].status == Status.Manufactured,
            "SupplyChain: product must be in Manufactured status"
        );

        _transferOwnership(_productId, _distributor, Status.InTransit, "Transferred to distributor for transport");
    }

    /**
     * @notice Distributor transfers product to a Retailer
     * @param _productId  ID of the product to transfer
     * @param _retailer   Address of a registered Retailer
     */
    function transferToRetailer(uint256 _productId, address _retailer)
        external
        productExists(_productId)
        onlyOwnerOf(_productId)
        onlyRole(Role.Distributor)
    {
        require(roles[_retailer] == Role.Retailer, "SupplyChain: target is not a retailer");
        require(
            products[_productId].status == Status.InTransit,
            "SupplyChain: product must be InTransit"
        );

        _transferOwnership(_productId, _retailer, Status.AtRetailer, "Transferred to retailer");
    }

    /**
     * @notice Retailer delivers product to a Customer
     * @param _productId  ID of the product to deliver
     * @param _customer   Address of a registered Customer
     */
    function deliverToCustomer(uint256 _productId, address _customer)
        external
        productExists(_productId)
        onlyOwnerOf(_productId)
        onlyRole(Role.Retailer)
    {
        require(roles[_customer] == Role.Customer, "SupplyChain: target is not a customer");
        require(
            products[_productId].status == Status.AtRetailer,
            "SupplyChain: product must be AtRetailer status"
        );

        _transferOwnership(_productId, _customer, Status.Delivered, "Delivered to final customer");
    }

    // ─────────────────────────────────────────────────────────────────
    //  Internal helpers
    // ─────────────────────────────────────────────────────────────────

    function _transferOwnership(
        uint256 _productId,
        address _newOwner,
        Status  _newStatus,
        string  memory _note
    ) internal {
        address previousOwner = products[_productId].currentOwner;

        products[_productId].currentOwner = _newOwner;
        products[_productId].status       = _newStatus;

        productHistory[_productId].push(HistoryRecord({
            from:      previousOwner,
            to:        _newOwner,
            status:    _newStatus,
            timestamp: block.timestamp,
            note:      _note
        }));

        emit OwnershipTransferred(_productId, previousOwner, _newOwner, _newStatus, block.timestamp);
    }

    // ─────────────────────────────────────────────────────────────────
    //  View / Query Functions
    // ─────────────────────────────────────────────────────────────────

    /**
     * @notice Retrieve full product details
     * @param _productId  Unique product ID
     * @return Product struct
     */
    function getProduct(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (Product memory)
    {
        return products[_productId];
    }

    /**
     * @notice Retrieve the complete audit trail for a product
     * @param _productId  Unique product ID
     * @return Array of HistoryRecord structs in chronological order
     */
    function getProductHistory(uint256 _productId)
        external
        view
        productExists(_productId)
        returns (HistoryRecord[] memory)
    {
        return productHistory[_productId];
    }

    /**
     * @notice Get the role of any address
     * @param _account  Address to query
     * @return Role enum value
     */
    function getRole(address _account) external view returns (Role) {
        return roles[_account];
    }

    /**
     * @notice Convenience: get the role of the calling wallet
     * @return Role enum value
     */
    function getMyRole() external view returns (Role) {
        return roles[msg.sender];
    }

    /**
     * @notice Get all product IDs owned by a specific address
     * @param _owner  Address to query
     * @return ids    Array of product IDs currently owned by _owner
     */
    function getProductsByOwner(address _owner)
        external
        view
        returns (uint256[] memory ids)
    {
        uint256 total = productCount;
        uint256 count = 0;

        // First pass: count
        for (uint256 i = 1; i <= total; i++) {
            if (products[i].currentOwner == _owner) count++;
        }

        // Second pass: fill
        ids = new uint256[](count);
        uint256 idx = 0;
        for (uint256 i = 1; i <= total; i++) {
            if (products[i].currentOwner == _owner) {
                ids[idx++] = i;
            }
        }
    }

    /**
     * @notice Get total number of products registered in the supply chain
     * @return Total product count
     */
    function getTotalProducts() external view returns (uint256) {
        return productCount;
    }
}
