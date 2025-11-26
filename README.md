# ENSCHILE Smart Contracts

A Hardhat-based project implementing the ENSCHILE token and secure token sale mechanism. This repository contains production-ready smart contracts built with OpenZeppelin's battle-tested libraries, featuring comprehensive test coverage and DAO governance capabilities.

## Project Overview

ENSCHILE is an ERC20 token designed for decentralized governance, implementing multiple OpenZeppelin extensions to enable voting, delegation, and secure token transfers. The project includes a secure token sale contract that handles USDT payments with built-in reentrancy protection and per-user purchase limits.

**Links:**
- Website: https://enschile.com
- Twitter: https://x.com/enschile
- Instagram: https://instagram.com/enschile.eth
- Telegram: https://t.me/ENSChileDAO

## Repository Structure

```
enschile_hardhat/
├── contracts/          # Smart contract source files
│   ├── ENSCHILE.sol    # Main governance token
│   ├── TokenSale.sol   # Secure token sale contract
│   ├── MockUSDT.sol    # Testing utility for USDT simulation
│   └── ReentrancyAttacker.sol  # Security testing contract
├── test/               # Comprehensive test suite
│   └── TokenSale.test.js
├── artifacts/          # Compiled contract artifacts
├── cache/             # Hardhat cache files
├── hardhat.config.js  # Hardhat configuration
└── package.json       # Project dependencies
```

### Technology Stack

- **Solidity**: `^0.8.28` (TokenSale), `^0.8.27` (ENSCHILE)
- **Hardhat**: `^2.27.0` - Development environment and testing framework
- **OpenZeppelin Contracts**: `^5.4.0` - Industry-standard secure contract libraries
- **Ethers.js**: `^6.15.0` - Ethereum library for interactions
- **Chai**: `^4.5.0` - Assertion library for testing

The project uses Hardhat's latest tooling including TypeChain for TypeScript support, gas reporting, and contract verification capabilities.

## Contracts

### ENSCHILE Token

**Contract File:** [`contracts/ENSCHILE.sol`](contracts/ENSCHILE.sol)  
**Etherscan:** `https://etherscan.io/address/0xeb5bfcdf6fdfd298c6bf8cad26d84f5e2cc8bcb1`

The ENSCHILE token is a feature-rich ERC20 implementation that serves as the governance token for the ENSCHILE DAO. It combines multiple OpenZeppelin extensions to provide comprehensive functionality:

```mermaid
graph TD
    A[ENSCHILE Token] --> B[ERC20 Base]
    A --> C[ERC20Burnable]
    A --> D[ERC1363]
    A --> E[ERC20Permit]
    A --> F[ERC20Votes]
    
    B --> G[Standard Token Operations]
    C --> H[Token Burning]
    D --> I[Payable Token Transfers]
    E --> J[Gasless Approvals]
    F --> K[On-Chain Voting]
    
    K --> L[Tally Integration]
    K --> M[Governor Compatibility]
```

**Key Features:**

- **ERC20 Standard**: Full compliance with the ERC20 token standard
- **ERC20Burnable**: Token holders can burn their tokens, reducing total supply
- **ERC1363**: Payable token standard enabling callbacks on transfers
- **ERC20Permit**: Gasless token approvals using EIP-2612 signatures
- **ERC20Votes**: On-chain voting power tracking for DAO governance

**Token Details:**
- **Name**: Enschile.eth
- **Symbol**: ENSCL
- **Total Supply**: 10,000,000 tokens (minted to recipient on deployment)
- **Decimals**: 18

The contract properly handles multiple inheritance by overriding `_update()` to maintain both ERC20 and ERC20Votes state, and `nonces()` to support both ERC20Permit and the base Nonces contract.

### TokenSale Contract

**Contract File:** [`contracts/TokenSale.sol`](contracts/TokenSale.sol)  
**Etherscan:** `https://etherscan.io/address/0xee76a46e117a4015e482e280a21967cf62ebda04`

A secure, production-ready token sale contract that handles USDT payments for ENSCHILE tokens. The contract implements multiple security layers and follows OpenZeppelin best practices.

```mermaid
sequenceDiagram
    participant User
    participant TokenSale
    participant USDT
    participant ENSCHILE
    participant Receiver

    User->>USDT: Approve TokenSale
    User->>TokenSale: buyTokens(amount)
    
    TokenSale->>TokenSale: Check reentrancy guard
    TokenSale->>TokenSale: Validate amount > 0
    TokenSale->>TokenSale: Check user limit (50k max)
    TokenSale->>ENSCHILE: Check available balance
    TokenSale->>TokenSale: Calculate USDT cost
    TokenSale->>USDT: Check user balance & allowance
    
    TokenSale->>TokenSale: Update userPurchased mapping
    TokenSale->>USDT: transferFrom(user, receiver, cost)
    TokenSale->>ENSCHILE: transfer(user, amount)
    TokenSale->>TokenSale: Emit TokensPurchased event
    
    Note over User,Receiver: Transaction complete
```

**Sale Parameters:**
- **Price**: 0.1 USDT per ENSCHILE token
- **Per-User Limit**: 50,000 tokens maximum
- **Payment Token**: USDT (6 decimals)
- **Sale Token**: ENSCHILE (18 decimals)

**Security Features:**

1. **ReentrancyGuard**: All state-changing functions are protected against reentrancy attacks using OpenZeppelin's ReentrancyGuard modifier
2. **Ownable**: Only the contract owner can withdraw unsold tokens
3. **Input Validation**: Comprehensive checks for zero addresses, zero amounts, and boundary conditions
4. **Safe Math**: Leverages Solidity 0.8+ built-in overflow protection
5. **Event Emission**: All critical operations emit events for transparency and off-chain tracking

**Functions:**

- `buyTokens(uint256 tokenAmount)`: Purchase ENSCHILE tokens with USDT
- `withdrawTokens(uint256 amount, address to)`: Owner-only function to withdraw unsold tokens
- `getUserPurchased(address user)`: View function to check user's total purchases
- `getAvailableTokens()`: View function to check remaining tokens for sale
- `getPrice()`: View function returning the fixed price per token

The contract uses the checks-effects-interactions pattern, updating state before external calls to minimize attack surface.

### Supporting Contracts

**MockUSDT** ([`contracts/MockUSDT.sol`](contracts/MockUSDT.sol)): A testing utility that mimics USDT's 6-decimal structure for local development and testing.

**ReentrancyAttacker** ([`contracts/ReentrancyAttacker.sol`](contracts/ReentrancyAttacker.sol)): A security testing contract that attempts reentrancy attacks to verify the TokenSale contract's protection mechanisms.

## Contract Strengths

### Security Architecture

Both contracts follow defense-in-depth principles:

**ENSCHILE Token:**
- Inherits from battle-tested OpenZeppelin contracts that have undergone extensive security audits
- Proper multiple inheritance resolution prevents function selector collisions
- ERC20Votes uses checkpointing to prevent voting power manipulation
- ERC20Permit reduces phishing risk by eliminating pre-approval transactions

**TokenSale Contract:**
- ReentrancyGuard prevents recursive calls that could drain funds
- Immutable variables for critical addresses prevent post-deployment tampering
- Comprehensive input validation catches edge cases before execution
- Owner-controlled withdrawal provides emergency mechanism while maintaining security

### Gas Efficiency

- **Immutable Variables**: `tokenToSell`, `paymentToken`, and `usdtReceiver` are immutable, saving gas on reads
- **Constant Values**: `PRICE_PER_TOKEN` and `MAX_TOKENS_PER_USER` are constants, stored in bytecode
- **Single Storage Update**: User purchase tracking uses a single mapping update per transaction
- **Event Optimization**: Events use `indexed` parameters for efficient filtering

### OpenZeppelin Best Practices

The contracts leverage OpenZeppelin's security patterns:

1. **Access Control**: Uses `Ownable` for simple ownership-based access control
2. **Reentrancy Protection**: Standard `ReentrancyGuard` implementation
3. **Token Standards**: Full compliance with ERC specifications
4. **Upgrade Safety**: While not upgradeable, the contracts use patterns compatible with proxy patterns if needed

### Transparency & Auditability

- All state changes emit events
- View functions provide complete contract state visibility
- No hidden functions or backdoors
- Clear error messages for debugging and user feedback

## Test Coverage

The test suite (`test/TokenSale.test.js`) provides comprehensive coverage with 640+ lines of tests:

**Test Categories:**

1. **Constructor Tests**: Validates deployment parameters and zero-address checks
2. **Buy Tokens - Success Cases**: Tests various purchase amounts, cumulative purchases, and edge cases like maximum limit
3. **Buy Tokens - Error Cases**: Tests insufficient balance, allowance, exceeding limits, and zero amounts
4. **Withdraw Tokens**: Tests owner-only access, multiple withdrawals, and error conditions
5. **View Functions**: Validates all read-only functions return correct data
6. **Price Calculations**: Tests price accuracy across different token amounts and decimal handling
7. **ReentrancyGuard**: Verifies protection mechanisms are in place
8. **Integration Tests**: Multi-user scenarios, balance tracking, and end-to-end flows

**Test Highlights:**

- Tests handle the 6-decimal (USDT) vs 18-decimal (ENSCHILE) difference correctly
- Validates cumulative purchase tracking across multiple transactions
- Verifies event emission with correct parameters
- Tests boundary conditions (zero, maximum, overflow scenarios)
- Includes integration tests simulating real-world usage patterns

The test suite uses Hardhat's network helpers and Chai matchers for comprehensive assertion coverage.

## DAO Governance & Tally Integration

The ENSCHILE token is designed for decentralized governance through its ERC20Votes implementation. This enables seamless integration with governance platforms like Tally.

### How ERC20Votes Enables DAO Governance

ERC20Votes extends the standard ERC20 token with voting power tracking. Each token transfer automatically updates voting power checkpoints, creating a historical record that prevents manipulation.

```mermaid
graph LR
    A[Token Holders] --> B[ENSCHILE Tokens]
    B --> C[Voting Power]
    C --> D[Tally Platform]
    D --> E[Proposals]
    E --> F[On-Chain Voting]
    F --> G[Governor Contract]
    G --> H[Execution]
    
    I[Delegation] --> C
    J[Snapshot] --> C
```

### Tally Platform Integration

Tally is a governance platform that works directly with OpenZeppelin's Governor contracts. The ENSCHILE token's ERC20Votes implementation makes it compatible with:

**OpenZeppelin Governor:**
- The token can be used as the voting token in any Governor contract
- Voting power is calculated from token balance at proposal creation time
- Delegation allows token holders to delegate voting power without transferring tokens

**Tally Features Enabled:**

1. **Proposal Creation**: Token holders with sufficient voting power can create proposals
2. **Voting**: Delegated voting power is used to vote on proposals
3. **Quorum**: Minimum voting power required for proposals to pass
4. **Timelock**: Optional delay between proposal approval and execution
5. **Delegation**: Token holders can delegate to themselves or others for voting

### Voting Power Mechanics

The ERC20Votes implementation uses a checkpoint system:

- **Checkpoints**: Historical snapshots of voting power at each block
- **Delegation**: Voting power can be delegated to any address (including self)
- **Past Voting Power**: Can query voting power at any historical block
- **Automatic Updates**: Voting power updates on every transfer

### Governance Workflow with Tally

```mermaid
sequenceDiagram
    participant Holder
    participant ENSCHILE
    participant Tally
    participant Governor
    participant Timelock

    Holder->>ENSCHILE: Delegate voting power
    Holder->>Tally: Create proposal
    Tally->>Governor: Submit proposal
    Governor->>ENSCHILE: Check voting power
    
    Note over Tally: Voting period
    
    Holder->>Tally: Vote on proposal
    Tally->>Governor: Cast vote
    
    Note over Governor: Proposal passes quorum
    
    Governor->>Timelock: Queue proposal
    Note over Timelock: Timelock delay
    Timelock->>Governor: Execute proposal
```

### Practical Governance Use Cases

- **Treasury Management**: Propose and vote on fund allocation
- **Protocol Upgrades**: Vote on smart contract upgrades or parameter changes
- **Community Grants**: Propose and approve community funding
- **Partnership Decisions**: Vote on strategic partnerships
- **Token Economics**: Modify token distribution or burning mechanisms

The combination of ERC20Votes and Tally provides a complete governance solution that's transparent, secure, and user-friendly.

## Contract Interaction Diagram

```mermaid
graph TB
    subgraph "Token Ecosystem"
        ENSCHILE[ENSCHILE Token]
        TokenSale[TokenSale Contract]
        USDT[USDT Payment Token]
    end
    
    subgraph "Users"
        Buyer[Token Buyer]
        Owner[Contract Owner]
        DAO[DAO Members]
    end
    
    subgraph "Governance"
        Tally[Tally Platform]
        Governor[Governor Contract]
    end
    
    Buyer -->|Approve USDT| USDT
    Buyer -->|buyTokens| TokenSale
    TokenSale -->|Transfer USDT| USDT
    TokenSale -->|Transfer ENSCHILE| ENSCHILE
    TokenSale -->|Emit Event| Buyer
    
    Owner -->|withdrawTokens| TokenSale
    TokenSale -->|Transfer ENSCHILE| Owner
    
    DAO -->|Hold| ENSCHILE
    DAO -->|Delegate| ENSCHILE
    ENSCHILE -->|Voting Power| Tally
    Tally -->|Proposals| Governor
    Governor -->|Execute| ENSCHILE
```

## Installation & Usage

### Prerequisites

- Node.js (v16 or higher)
- npm or yarn
- Git

### Setup

```bash
# Clone the repository
git clone <repository-url>
cd enschile_hardhat

# Install dependencies
npm install

# Copy environment file
cp .env.example .env

# Add your configuration to .env
# MAINNET_RPC_URL=your_rpc_url
# SEPOLIA_RPC_URL=your_testnet_rpc_url
# PRIVATE_KEY=your_private_key
```

### Compile Contracts

```bash
npx hardhat compile
```

### Run Tests

```bash
# Run all tests
npx hardhat test

# Run with gas reporting
REPORT_GAS=true npx hardhat test

# Run with coverage
npx hardhat coverage
```

### Deploy Contracts

Deployment scripts are available in the `scripts/` folder. Configure your network settings in `hardhat.config.js` and `.env` before deploying.

## Network Configuration

The project is configured for:
- **Mainnet**: Ethereum mainnet deployment
- **Sepolia**: Ethereum testnet for testing

Add your RPC URLs and private keys to `.env` (never commit this file).

## Security Considerations

- Contracts use OpenZeppelin's audited libraries
- Reentrancy protection on all state-changing functions
- Input validation on all user inputs
- Immutable critical addresses prevent post-deployment changes
- Owner-controlled emergency functions
- Comprehensive test coverage

**Note**: Always audit contracts before mainnet deployment. This code is provided as-is for educational and development purposes.

## License

MIT License - See contract headers for details.

## Contributing

This is the official ENSCHILE smart contract repository. For questions or issues, please contact the development team through the official channels listed above.

---

*Last updated: [Current Date]*
