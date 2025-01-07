const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);

  const Token = await hre.ethers.getContractFactory("HopeToken");
  const token = await Token.deploy(deployer.address);
  console.log("HopeToken:", await token.getAddress());
}

main().catch((e) => { console.error(e); process.exitCode = 1; });
