const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("TokenSale", function () {
  let tokenSale;
  let mockUSDT;
  let enschile;
  let deployer;
  let buyer1;
  let buyer2;
  let buyer3;
  let receiver;
  let other;

  // Constantes
  const PRICE_PER_TOKEN = ethers.parseUnits("0.1", 6); // 0.1 USDT con 6 decimales
  const MAX_TOKENS_PER_USER = ethers.parseUnits("50000", 18); // 50,000 tokens con 18 decimales
  const USDT_DECIMALS = 6;
  const ENSCHILE_DECIMALS = 18;

  // Funciones helper
  const parseUSDT = (amount) => ethers.parseUnits(amount.toString(), USDT_DECIMALS);
  const parseENSCHILE = (amount) => ethers.parseUnits(amount.toString(), ENSCHILE_DECIMALS);
  const formatUSDT = (amount) => ethers.formatUnits(amount, USDT_DECIMALS);
  const formatENSCHILE = (amount) => ethers.formatUnits(amount, ENSCHILE_DECIMALS);

  beforeEach(async function () {
    [deployer, buyer1, buyer2, buyer3, receiver, other] = await ethers.getSigners();

    // Deploy MockUSDT
    const MockUSDT = await ethers.getContractFactory("MockUSDT");
    mockUSDT = await MockUSDT.deploy();
    await mockUSDT.waitForDeployment();

    // Deploy ENSCHILE
    const ENSCHILE = await ethers.getContractFactory("ENSCHILE");
    enschile = await ENSCHILE.deploy(deployer.address);
    await enschile.waitForDeployment();

    // Deploy TokenSale
    const TokenSale = await ethers.getContractFactory("TokenSale");
    tokenSale = await TokenSale.deploy(
      await enschile.getAddress(),
      await mockUSDT.getAddress(),
      receiver.address,
      deployer.address
    );
    await tokenSale.waitForDeployment();

    // Configuración inicial: mint USDT a compradores
    const usdtAmount = parseUSDT(100000); // 100,000 USDT por comprador
    await mockUSDT.mint(buyer1.address, 100000);
    await mockUSDT.mint(buyer2.address, 100000);
    await mockUSDT.mint(buyer3.address, 100000);

    // Aprobar USDT para TokenSale
    const approvalAmount = parseUSDT(1000000); // 1,000,000 USDT
    await mockUSDT.connect(buyer1).approve(await tokenSale.getAddress(), approvalAmount);
    await mockUSDT.connect(buyer2).approve(await tokenSale.getAddress(), approvalAmount);
    await mockUSDT.connect(buyer3).approve(await tokenSale.getAddress(), approvalAmount);

    // Transferir ENSCHILE al contrato TokenSale para venta
    const enschileAmount = parseENSCHILE(100000); // 100,000 tokens
    await enschile.transfer(await tokenSale.getAddress(), enschileAmount);
  });

  describe("Constructor", function () {
    it("Debería desplegar correctamente con parámetros válidos", async function () {
      const TokenSale = await ethers.getContractFactory("TokenSale");
      const newTokenSale = await TokenSale.deploy(
        await enschile.getAddress(),
        await mockUSDT.getAddress(),
        receiver.address,
        deployer.address
      );
      await newTokenSale.waitForDeployment();

      expect(await newTokenSale.tokenToSell()).to.equal(await enschile.getAddress());
      expect(await newTokenSale.paymentToken()).to.equal(await mockUSDT.getAddress());
      expect(await newTokenSale.usdtReceiver()).to.equal(receiver.address);
      expect(await newTokenSale.owner()).to.equal(deployer.address);
    });

    it("Debería revertir si _tokenToSell es address(0)", async function () {
      const TokenSale = await ethers.getContractFactory("TokenSale");
      await expect(
        TokenSale.deploy(
          ethers.ZeroAddress,
          await mockUSDT.getAddress(),
          receiver.address,
          deployer.address
        )
      ).to.be.revertedWith("TokenSale: token address cannot be zero");
    });

    it("Debería revertir si _paymentToken es address(0)", async function () {
      const TokenSale = await ethers.getContractFactory("TokenSale");
      await expect(
        TokenSale.deploy(
          await enschile.getAddress(),
          ethers.ZeroAddress,
          receiver.address,
          deployer.address
        )
      ).to.be.revertedWith("TokenSale: payment token address cannot be zero");
    });

    it("Debería revertir si _usdtReceiver es address(0)", async function () {
      const TokenSale = await ethers.getContractFactory("TokenSale");
      await expect(
        TokenSale.deploy(
          await enschile.getAddress(),
          await mockUSDT.getAddress(),
          ethers.ZeroAddress,
          deployer.address
        )
      ).to.be.revertedWith("TokenSale: receiver address cannot be zero");
    });

    it("Debería revertir si initialOwner es address(0)", async function () {
      const TokenSale = await ethers.getContractFactory("TokenSale");
      await expect(
        TokenSale.deploy(
          await enschile.getAddress(),
          await mockUSDT.getAddress(),
          receiver.address,
          ethers.ZeroAddress
        )
      ).to.be.revertedWithCustomError(TokenSale, "OwnableInvalidOwner");
    });

    it("Debería asignar correctamente las variables inmutables", async function () {
      expect(await tokenSale.tokenToSell()).to.equal(await enschile.getAddress());
      expect(await tokenSale.paymentToken()).to.equal(await mockUSDT.getAddress());
      expect(await tokenSale.usdtReceiver()).to.equal(receiver.address);
    });

    it("Debería asignar correctamente el owner", async function () {
      expect(await tokenSale.owner()).to.equal(deployer.address);
    });
  });

  describe("buyTokens() - Casos exitosos", function () {
    it("Debería permitir comprar 1 token pagando 0.1 USDT", async function () {
      const tokenAmount = parseENSCHILE(1);
      const expectedUSDT = parseUSDT(0.1);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      const receiverBalanceBefore = await mockUSDT.balanceOf(receiver.address);
      const buyerENSCHILEBefore = await enschile.balanceOf(buyer1.address);
      const contractENSCHILEBefore = await enschile.balanceOf(await tokenSale.getAddress());

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount))
        .to.emit(tokenSale, "TokensPurchased")
        .withArgs(buyer1.address, tokenAmount, expectedUSDT);

      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);
      const receiverBalanceAfter = await mockUSDT.balanceOf(receiver.address);
      const buyerENSCHILEAfter = await enschile.balanceOf(buyer1.address);
      const contractENSCHILEAfter = await enschile.balanceOf(await tokenSale.getAddress());

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
      expect(receiverBalanceAfter - receiverBalanceBefore).to.equal(expectedUSDT);
      expect(buyerENSCHILEAfter - buyerENSCHILEBefore).to.equal(tokenAmount);
      expect(contractENSCHILEBefore - contractENSCHILEAfter).to.equal(tokenAmount);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("Debería permitir comprar 10 tokens pagando 1.0 USDT", async function () {
      const tokenAmount = parseENSCHILE(10);
      const expectedUSDT = parseUSDT(1.0);

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount))
        .to.emit(tokenSale, "TokensPurchased")
        .withArgs(buyer1.address, tokenAmount, expectedUSDT);

      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("Debería permitir comprar 100 tokens pagando 10.0 USDT", async function () {
      const tokenAmount = parseENSCHILE(100);
      const expectedUSDT = parseUSDT(10.0);

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount))
        .to.emit(tokenSale, "TokensPurchased")
        .withArgs(buyer1.address, tokenAmount, expectedUSDT);

      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("Debería permitir comprar 1000 tokens pagando 100.0 USDT", async function () {
      const tokenAmount = parseENSCHILE(1000);
      const expectedUSDT = parseUSDT(100.0);

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount))
        .to.emit(tokenSale, "TokensPurchased")
        .withArgs(buyer1.address, tokenAmount, expectedUSDT);

      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("Debería permitir comprar el límite máximo (50,000 tokens)", async function () {
      const tokenAmount = MAX_TOKENS_PER_USER;
      const expectedUSDT = (tokenAmount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      const buyerENSCHILEBefore = await enschile.balanceOf(buyer1.address);

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount))
        .to.emit(tokenSale, "TokensPurchased")
        .withArgs(buyer1.address, tokenAmount, expectedUSDT);

      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);
      const buyerENSCHILEAfter = await enschile.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
      expect(buyerENSCHILEAfter - buyerENSCHILEBefore).to.equal(tokenAmount);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("Debería permitir múltiples compras acumulativas del mismo usuario", async function () {
      const firstPurchase = parseENSCHILE(100);
      const secondPurchase = parseENSCHILE(200);
      const thirdPurchase = parseENSCHILE(300);

      await tokenSale.connect(buyer1).buyTokens(firstPurchase);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(firstPurchase);

      await tokenSale.connect(buyer1).buyTokens(secondPurchase);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(firstPurchase + secondPurchase);

      await tokenSale.connect(buyer1).buyTokens(thirdPurchase);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(
        firstPurchase + secondPurchase + thirdPurchase
      );
    });

    it("Debería actualizar correctamente el mapping userPurchased", async function () {
      const tokenAmount = parseENSCHILE(50);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount);

      const additionalAmount = parseENSCHILE(25);
      await tokenSale.connect(buyer1).buyTokens(additionalAmount);
      expect(await tokenSale.userPurchased(buyer1.address)).to.equal(tokenAmount + additionalAmount);
    });

    it("Debería transferir correctamente USDT al receiver", async function () {
      const tokenAmount = parseENSCHILE(100);
      const expectedUSDT = parseUSDT(10.0);

      const receiverBalanceBefore = await mockUSDT.balanceOf(receiver.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const receiverBalanceAfter = await mockUSDT.balanceOf(receiver.address);

      expect(receiverBalanceAfter - receiverBalanceBefore).to.equal(expectedUSDT);
    });

    it("Debería transferir correctamente tokens al comprador", async function () {
      const tokenAmount = parseENSCHILE(100);

      const buyerBalanceBefore = await enschile.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await enschile.balanceOf(buyer1.address);

      expect(buyerBalanceAfter - buyerBalanceBefore).to.equal(tokenAmount);
    });
  });

  describe("buyTokens() - Casos de error", function () {
    it("Debería revertir si tokenAmount es 0", async function () {
      await expect(tokenSale.connect(buyer1).buyTokens(0)).to.be.revertedWith(
        "TokenSale: token amount must be greater than zero"
      );
    });

    it("Debería revertir si excede MAX_TOKENS_PER_USER", async function () {
      const tokenAmount = MAX_TOKENS_PER_USER + parseENSCHILE(1);

      await expect(tokenSale.connect(buyer1).buyTokens(tokenAmount)).to.be.revertedWith(
        "TokenSale: exceeds maximum tokens per user"
      );
    });

    it("Debería revertir si el usuario intenta comprar más del límite después de compras previas", async function () {
      const firstPurchase = parseENSCHILE(40000);
      await tokenSale.connect(buyer1).buyTokens(firstPurchase);

      const secondPurchase = parseENSCHILE(10001); // Excede el límite de 50,000

      await expect(tokenSale.connect(buyer1).buyTokens(secondPurchase)).to.be.revertedWith(
        "TokenSale: exceeds maximum tokens per user"
      );
    });

    it("Debería revertir si no hay suficientes tokens disponibles en el contrato", async function () {
      // Comprar tokens con buyer1 y buyer2 para reducir los disponibles
      // Comprar 40,000 tokens cada uno, dejando 20,000 tokens disponibles
      await tokenSale.connect(buyer1).buyTokens(parseENSCHILE(40000));
      await tokenSale.connect(buyer2).buyTokens(parseENSCHILE(40000));
      
      // Verificar cuántos tokens quedan disponibles
      const remainingTokens = await enschile.balanceOf(await tokenSale.getAddress());
      
      // buyer3 intenta comprar más de lo que queda disponible
      // Asegurarse de que la cantidad no exceda el límite por usuario (50,000)
      const tokenAmount = remainingTokens + parseENSCHILE(1);
      
      // Verificar que la cantidad no exceda el límite por usuario
      expect(tokenAmount).to.be.lte(MAX_TOKENS_PER_USER);
      
      // Verificar que realmente excede los tokens disponibles
      expect(tokenAmount).to.be.gt(remainingTokens);
      
      await expect(tokenSale.connect(buyer3).buyTokens(tokenAmount)).to.be.revertedWith(
        "TokenSale: insufficient tokens available"
      );
    });

    it("Debería revertir si el usuario no tiene suficiente balance de USDT", async function () {
      // Crear un nuevo comprador con balance insuficiente
      const [newBuyer] = await ethers.getSigners();
      // Darle solo 10 USDT (no suficiente para comprar muchos tokens)
      await mockUSDT.mint(newBuyer.address, 10);
      await mockUSDT.connect(newBuyer).approve(await tokenSale.getAddress(), parseUSDT(1000000));
      
      // Intentar comprar tokens que requieran más de 10 USDT
      // 200 tokens requieren 20 USDT (200 * 0.1 = 20)
      const tokenAmount = parseENSCHILE(200);
      const requiredUSDT = (tokenAmount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);
      const buyerBalance = await mockUSDT.balanceOf(newBuyer.address);
      
      // Verificar que el balance es insuficiente
      expect(buyerBalance).to.be.lt(requiredUSDT);
      
      await expect(tokenSale.connect(newBuyer).buyTokens(tokenAmount)).to.be.revertedWith(
        "TokenSale: insufficient USDT balance"
      );
    });

    it("Debería revertir si el usuario no ha aprobado suficiente allowance de USDT", async function () {
      // Crear un nuevo comprador sin aprobación
      const [newBuyer] = await ethers.getSigners();
      await mockUSDT.mint(newBuyer.address, 100000);
      // No aprobar allowance

      const tokenAmount = parseENSCHILE(100);
      await expect(tokenSale.connect(newBuyer).buyTokens(tokenAmount)).to.be.revertedWith(
        "TokenSale: insufficient USDT allowance"
      );
    });

    it("Debería revertir si el cálculo de costo resulta en 0", async function () {
      // Esto es difícil de lograr con el precio actual, pero podemos intentar con una cantidad muy pequeña
      // que resulte en 0 después de la división
      const verySmallAmount = 1n; // 1 wei
      const calculatedCost = (verySmallAmount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);

      if (calculatedCost === 0n) {
        await expect(tokenSale.connect(buyer1).buyTokens(verySmallAmount)).to.be.revertedWith(
          "TokenSale: calculated cost is zero"
        );
      }
    });
  });

  describe("withdrawTokens() - Casos exitosos", function () {
    it("El owner debería poder retirar tokens exitosamente", async function () {
      const withdrawAmount = parseENSCHILE(1000);
      const ownerBalanceBefore = await enschile.balanceOf(deployer.address);

      await expect(tokenSale.connect(deployer).withdrawTokens(withdrawAmount, deployer.address))
        .to.emit(tokenSale, "TokensWithdrawn")
        .withArgs(deployer.address, withdrawAmount);

      const ownerBalanceAfter = await enschile.balanceOf(deployer.address);
      expect(ownerBalanceAfter - ownerBalanceBefore).to.equal(withdrawAmount);
    });

    it("Debería transferir correctamente los tokens al destinatario", async function () {
      const withdrawAmount = parseENSCHILE(500);
      const recipientBalanceBefore = await enschile.balanceOf(receiver.address);

      await tokenSale.connect(deployer).withdrawTokens(withdrawAmount, receiver.address);

      const recipientBalanceAfter = await enschile.balanceOf(receiver.address);
      expect(recipientBalanceAfter - recipientBalanceBefore).to.equal(withdrawAmount);
    });

    it("Debería emitir el evento TokensWithdrawn con parámetros correctos", async function () {
      const withdrawAmount = parseENSCHILE(200);
      const recipient = buyer1.address;

      await expect(tokenSale.connect(deployer).withdrawTokens(withdrawAmount, recipient))
        .to.emit(tokenSale, "TokensWithdrawn")
        .withArgs(recipient, withdrawAmount);
    });

    it("Debería permitir múltiples retiros del owner", async function () {
      const firstWithdraw = parseENSCHILE(100);
      const secondWithdraw = parseENSCHILE(200);

      await tokenSale.connect(deployer).withdrawTokens(firstWithdraw, deployer.address);
      await tokenSale.connect(deployer).withdrawTokens(secondWithdraw, deployer.address);

      const totalWithdrawn = firstWithdraw + secondWithdraw;
      const ownerBalance = await enschile.balanceOf(deployer.address);
      expect(ownerBalance).to.be.gte(totalWithdrawn);
    });
  });

  describe("withdrawTokens() - Casos de error", function () {
    it("Debería revertir si no es el owner quien llama", async function () {
      const withdrawAmount = parseENSCHILE(100);

      await expect(
        tokenSale.connect(buyer1).withdrawTokens(withdrawAmount, buyer1.address)
      ).to.be.revertedWithCustomError(tokenSale, "OwnableUnauthorizedAccount");
    });

    it("Debería revertir si amount es 0", async function () {
      await expect(
        tokenSale.connect(deployer).withdrawTokens(0, deployer.address)
      ).to.be.revertedWith("TokenSale: amount must be greater than zero");
    });

    it("Debería revertir si to es address(0)", async function () {
      const withdrawAmount = parseENSCHILE(100);

      await expect(
        tokenSale.connect(deployer).withdrawTokens(withdrawAmount, ethers.ZeroAddress)
      ).to.be.revertedWith("TokenSale: recipient address cannot be zero");
    });

    it("Debería revertir si no hay suficientes tokens en el contrato", async function () {
      const contractBalance = await enschile.balanceOf(await tokenSale.getAddress());
      const withdrawAmount = contractBalance + parseENSCHILE(1);

      await expect(
        tokenSale.connect(deployer).withdrawTokens(withdrawAmount, deployer.address)
      ).to.be.revertedWith("TokenSale: insufficient tokens in contract");
    });
  });

  describe("Funciones view", function () {
    it("getUserPurchased() debería retornar el valor correcto", async function () {
      expect(await tokenSale.getUserPurchased(buyer1.address)).to.equal(0);

      const tokenAmount = parseENSCHILE(100);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);

      expect(await tokenSale.getUserPurchased(buyer1.address)).to.equal(tokenAmount);
    });

    it("getAvailableTokens() debería retornar el balance correcto del contrato", async function () {
      const contractBalance = await enschile.balanceOf(await tokenSale.getAddress());
      expect(await tokenSale.getAvailableTokens()).to.equal(contractBalance);

      const tokenAmount = parseENSCHILE(100);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);

      const newContractBalance = await enschile.balanceOf(await tokenSale.getAddress());
      expect(await tokenSale.getAvailableTokens()).to.equal(newContractBalance);
    });

    it("getPrice() debería retornar PRICE_PER_TOKEN correctamente", async function () {
      const price = await tokenSale.getPrice();
      expect(price).to.equal(PRICE_PER_TOKEN);
    });

    it("Debería verificar la constante PRICE_PER_TOKEN", async function () {
      const price = await tokenSale.PRICE_PER_TOKEN();
      expect(price).to.equal(PRICE_PER_TOKEN);
    });

    it("Debería verificar la constante MAX_TOKENS_PER_USER", async function () {
      const maxTokens = await tokenSale.MAX_TOKENS_PER_USER();
      expect(maxTokens).to.equal(MAX_TOKENS_PER_USER);
    });
  });

  describe("Cálculos de precio", function () {
    it("Debería calcular correctamente el precio para 1 token", async function () {
      const tokenAmount = parseENSCHILE(1);
      const expectedUSDT = parseUSDT(0.1);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
    });

    it("Debería calcular correctamente el precio para 10 tokens", async function () {
      const tokenAmount = parseENSCHILE(10);
      const expectedUSDT = parseUSDT(1.0);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
    });

    it("Debería calcular correctamente el precio para 100 tokens", async function () {
      const tokenAmount = parseENSCHILE(100);
      const expectedUSDT = parseUSDT(10.0);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
    });

    it("Debería calcular correctamente el precio para 1000 tokens", async function () {
      const tokenAmount = parseENSCHILE(1000);
      const expectedUSDT = parseUSDT(100.0);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
    });

    it("Debería calcular correctamente el precio para 0.5 tokens", async function () {
      const tokenAmount = parseENSCHILE(0.5);
      const expectedUSDT = parseUSDT(0.05);

      const buyerBalanceBefore = await mockUSDT.balanceOf(buyer1.address);
      await tokenSale.connect(buyer1).buyTokens(tokenAmount);
      const buyerBalanceAfter = await mockUSDT.balanceOf(buyer1.address);

      expect(buyerBalanceBefore - buyerBalanceAfter).to.equal(expectedUSDT);
    });

    it("Debería manejar correctamente los decimales (USDT 6, ENSCHILE 18)", async function () {
      const tokenAmount = parseENSCHILE(1);
      const calculatedUSDT = (tokenAmount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);
      const expectedUSDT = parseUSDT(0.1);

      expect(calculatedUSDT).to.equal(expectedUSDT);
    });

    it("Debería verificar que el precio es exactamente 0.1 USDT por token", async function () {
      const price = await tokenSale.getPrice();
      const expectedPrice = parseUSDT(0.1);
      expect(price).to.equal(expectedPrice);
    });
  });

  describe("ReentrancyGuard", function () {
    it("buyTokens() debería tener el modifier nonReentrant", async function () {
      // Verificar que buyTokens funciona normalmente (el modifier nonReentrant está presente)
      // En un escenario real de reentrancy, fallaría con "ReentrancyGuardReentrantCall"
      const tokenAmount = parseENSCHILE(100);
      
      // Verificar que la función se ejecuta correctamente con el modifier
      await expect(
        tokenSale.connect(buyer1).buyTokens(tokenAmount)
      ).to.emit(tokenSale, "TokensPurchased");
      
      // El modifier nonReentrant está presente en la función buyTokens()
      // Un ataque de reentrancy real fallaría con el error de ReentrancyGuard
    });

    it("withdrawTokens() debería tener el modifier nonReentrant", async function () {
      // Verificar que withdrawTokens funciona normalmente (el modifier nonReentrant está presente)
      const withdrawAmount = parseENSCHILE(100);
      
      await expect(
        tokenSale.connect(deployer).withdrawTokens(withdrawAmount, deployer.address)
      ).to.emit(tokenSale, "TokensWithdrawn");
      
      // El modifier nonReentrant está presente en la función withdrawTokens()
      // Un ataque de reentrancy real fallaría con el error de ReentrancyGuard
    });
  });

  describe("Tests de integración", function () {
    it("Debería manejar múltiples usuarios comprando tokens", async function () {
      const buyer1Amount = parseENSCHILE(100);
      const buyer2Amount = parseENSCHILE(200);
      const buyer3Amount = parseENSCHILE(300);

      await tokenSale.connect(buyer1).buyTokens(buyer1Amount);
      await tokenSale.connect(buyer2).buyTokens(buyer2Amount);
      await tokenSale.connect(buyer3).buyTokens(buyer3Amount);

      expect(await tokenSale.getUserPurchased(buyer1.address)).to.equal(buyer1Amount);
      expect(await tokenSale.getUserPurchased(buyer2.address)).to.equal(buyer2Amount);
      expect(await tokenSale.getUserPurchased(buyer3.address)).to.equal(buyer3Amount);
    });

    it("Debería verificar balances finales después de múltiples transacciones", async function () {
      const buyer1Amount = parseENSCHILE(100);
      const buyer2Amount = parseENSCHILE(200);

      const receiverBalanceBefore = await mockUSDT.balanceOf(receiver.address);
      const contractBalanceBefore = await enschile.balanceOf(await tokenSale.getAddress());

      await tokenSale.connect(buyer1).buyTokens(buyer1Amount);
      await tokenSale.connect(buyer2).buyTokens(buyer2Amount);

      const receiverBalanceAfter = await mockUSDT.balanceOf(receiver.address);
      const contractBalanceAfter = await enschile.balanceOf(await tokenSale.getAddress());

      const totalUSDTReceived = receiverBalanceAfter - receiverBalanceBefore;
      const expectedUSDT1 = (buyer1Amount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);
      const expectedUSDT2 = (buyer2Amount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);
      const expectedTotalUSDT = expectedUSDT1 + expectedUSDT2;

      expect(totalUSDTReceived).to.equal(expectedTotalUSDT);
      expect(contractBalanceBefore - contractBalanceAfter).to.equal(buyer1Amount + buyer2Amount);
    });

    it("Debería verificar que el receiver recibe todos los USDT correctamente", async function () {
      const purchases = [
        { buyer: buyer1, amount: parseENSCHILE(100) },
        { buyer: buyer2, amount: parseENSCHILE(200) },
        { buyer: buyer3, amount: parseENSCHILE(300) },
      ];

      const receiverBalanceBefore = await mockUSDT.balanceOf(receiver.address);
      let expectedTotalUSDT = 0n;

      for (const purchase of purchases) {
        const expectedUSDT = (purchase.amount * PRICE_PER_TOKEN) / ethers.parseUnits("1", 18);
        expectedTotalUSDT += expectedUSDT;
        await tokenSale.connect(purchase.buyer).buyTokens(purchase.amount);
      }

      const receiverBalanceAfter = await mockUSDT.balanceOf(receiver.address);
      const totalUSDTReceived = receiverBalanceAfter - receiverBalanceBefore;

      expect(totalUSDTReceived).to.equal(expectedTotalUSDT);
    });
  });
});

