// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {IERC20} from "@openzeppelin/contracts/token/ERC20/IERC20.sol";

interface ITokenSale {
    function buyTokens(uint256 tokenAmount) external;
}

contract ReentrancyAttacker {
    ITokenSale public tokenSale;
    IERC20 public paymentToken;
    IERC20 public tokenToSell;
    bool public attacking;

    constructor(address _tokenSale, address _paymentToken, address _tokenToSell) {
        tokenSale = ITokenSale(_tokenSale);
        paymentToken = IERC20(_paymentToken);
        tokenToSell = IERC20(_tokenToSell);
    }

    function attack(uint256 tokenAmount) external {
        attacking = true;
        tokenSale.buyTokens(tokenAmount);
        attacking = false;
    }

    // Esta función será llamada durante la transferencia de tokens si el token
    // implementa callbacks (como ERC1363), pero como ENSCHILE es ERC1363,
    // podemos intentar reentrancy aquí
    function onTransferReceived(
        address,
        address,
        uint256,
        bytes memory
    ) external returns (bytes4) {
        if (attacking) {
            // Intentar reentrancy
            uint256 amount = 1 * 10**18; // 1 token
            try tokenSale.buyTokens(amount) {} catch {}
        }
        return this.onTransferReceived.selector;
    }
}

