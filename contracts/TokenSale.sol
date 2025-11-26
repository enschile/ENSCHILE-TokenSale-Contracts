/*
 ________  __    __   ______    ______   __    __  ______  __        ________ 
/        |/  \  /  | /      \  /      \ /  |  /  |/      |/  |      /        |
$$$$$$$$/ $$  \ $$ |/$$$$$$  |/$$$$$$  |$$ |  $$ |$$$$$$/ $$ |      $$$$$$$$/ 
$$ |__    $$$  \$$ |$$ \__$$/ $$ |  $$/ $$ |__$$ |  $$ |  $$ |      $$ |__    
$$    |   $$$$  $$ |$$      \ $$ |      $$    $$ |  $$ |  $$ |      $$    |   
$$$$$/    $$ $$ $$ | $$$$$$  |$$ |   __ $$$$$$$$ |  $$ |  $$ |      $$$$$/    
$$ |_____ $$ |$$$$ |/  \__$$ |$$ \__/  |$$ |  $$ | _$$ |_ $$ |_____ $$ |_____ 
$$       |$$ | $$$ |$$    $$/ $$    $$/ $$ |  $$ |/ $$   |$$       |$$       |
$$$$$$$$/ $$/   $$/  $$$$$$/   $$$$$$/  $$/   $$/ $$$$$$/ $$$$$$$$/ $$$$$$$$/ 

- Website: https://enschile.com
- Twitter: https://x.com/enschile
- Instagram: https://instagram.com/enschile.eth
- Telegram: https://t.me/ENSChileDAO
*/
// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import {ReentrancyGuard} from "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import {Ownable} from "@openzeppelin/contracts/access/Ownable.sol";

contract TokenSale is ReentrancyGuard, Ownable {
    IERC20 public immutable tokenToSell;
    IERC20 public immutable paymentToken;
    address public immutable usdtReceiver;
    
    uint256 public constant PRICE_PER_TOKEN = 0.1 * 10**6;
    
    uint256 public constant MAX_TOKENS_PER_USER = 50_000 * 10**18;
    
    mapping(address => uint256) public userPurchased;
    
    event TokensPurchased(address indexed buyer, uint256 tokenAmount, uint256 usdtPaid);
    event TokensWithdrawn(address indexed to, uint256 amount);
    
    constructor(
        address _tokenToSell,
        address _paymentToken,
        address _usdtReceiver,
        address initialOwner
    ) Ownable(initialOwner) {
        require(_tokenToSell != address(0), "TokenSale: token address cannot be zero");
        require(_paymentToken != address(0), "TokenSale: payment token address cannot be zero");
        require(_usdtReceiver != address(0), "TokenSale: receiver address cannot be zero");
        require(initialOwner != address(0), "TokenSale: owner address cannot be zero");
        
        tokenToSell = IERC20(_tokenToSell);
        paymentToken = IERC20(_paymentToken);
        usdtReceiver = _usdtReceiver;
    }
    
    function buyTokens(uint256 tokenAmount) external nonReentrant {
        require(tokenAmount > 0, "TokenSale: token amount must be greater than zero");
        
        uint256 newTotal = userPurchased[msg.sender] + tokenAmount;
        require(
            newTotal <= MAX_TOKENS_PER_USER,
            "TokenSale: exceeds maximum tokens per user"
        );
        
        uint256 availableTokens = tokenToSell.balanceOf(address(this));
        require(
            availableTokens >= tokenAmount,
            "TokenSale: insufficient tokens available"
        );
        
        uint256 usdtCost = (tokenAmount * PRICE_PER_TOKEN) / 1e18;
        require(usdtCost > 0, "TokenSale: calculated cost is zero");
        
        uint256 userBalance = paymentToken.balanceOf(msg.sender);
        uint256 userAllowance = paymentToken.allowance(msg.sender, address(this));
        require(userBalance >= usdtCost, "TokenSale: insufficient USDT balance");
        require(userAllowance >= usdtCost, "TokenSale: insufficient USDT allowance");
        
        userPurchased[msg.sender] = newTotal;
        
        require(
            paymentToken.transferFrom(msg.sender, usdtReceiver, usdtCost),
            "TokenSale: USDT transfer failed"
        );
        
        require(
            tokenToSell.transfer(msg.sender, tokenAmount),
            "TokenSale: token transfer failed"
        );
        
        emit TokensPurchased(msg.sender, tokenAmount, usdtCost);
    }
    
    function withdrawTokens(uint256 amount, address to) external onlyOwner nonReentrant {
        require(amount > 0, "TokenSale: amount must be greater than zero");
        require(to != address(0), "TokenSale: recipient address cannot be zero");
        
        uint256 contractBalance = tokenToSell.balanceOf(address(this));
        require(contractBalance >= amount, "TokenSale: insufficient tokens in contract");
        
        require(
            tokenToSell.transfer(to, amount),
            "TokenSale: token transfer failed"
        );
        
        emit TokensWithdrawn(to, amount);
    }
    
    function getUserPurchased(address user) external view returns (uint256) {
        return userPurchased[user];
    }
    
    function getAvailableTokens() external view returns (uint256) {
        return tokenToSell.balanceOf(address(this));
    }
    
    function getPrice() external pure returns (uint256) {
        return PRICE_PER_TOKEN;
    }
}

