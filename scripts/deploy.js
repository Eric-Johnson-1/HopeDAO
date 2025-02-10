const hre = require("hardhat");

async function main() {
  const [deployer] = await hre.ethers.getSigners();
  console.log("Deployer:", deployer.address);
  const Token = await hre.ethers.getContractFactory("HopeToken");
  const token = await Token.deploy(deployer.address);
  console.log("HopeToken:", await token.getAddress());
  const Timelock = await hre.ethers.getContractFactory("HopeTimelock");
  const timelock = await Timelock.deploy([deployer.address], [deployer.address], deployer.address);
  console.log("HopeTimelock:", await timelock.getAddress());
  const Treasury = await hre.ethers.getContractFactory("Treasury");
  const treasury = await Treasury.deploy(await timelock.getAddress(), deployer.address, hre.ethers.parseEther("100"));
  console.log("Treasury:", await treasury.getAddress());
  const Factory = await hre.ethers.getContractFactory("CampaignFactory");
  const factory = await Factory.deploy(await timelock.getAddress(), await treasury.getAddress(), 50);
  console.log("CampaignFactory:", await factory.getAddress());
  console.log("\nDone!");
}
main().catch((e) => { console.error(e); process.exitCode = 1; });
