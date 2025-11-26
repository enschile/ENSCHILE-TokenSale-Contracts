// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

import {ERC20} from "@openzeppelin/contracts/token/ERC20/ERC20.sol";

contract MockUSDT is ERC20 {
    constructor() ERC20("Tether USD", "USDT") {
        // El contrato inicia sin suministro inicial
        // Los tokens se pueden mintear usando la función mint()
    }

    /**
     * @dev Función para mintear tokens a cualquier dirección
     * @param to Dirección que recibirá los tokens
     * @param amount Cantidad de tokens a mintear (en unidades base, sin decimales)
     */
    function mint(address to, uint256 amount) external {
        _mint(to, amount * 10 ** decimals());
    }

    /**
     * @dev Override de decimals para usar 6 decimales como USDT real
     */
    function decimals() public pure override returns (uint8) {
        return 6;
    }
}

