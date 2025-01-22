const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Treasury", function () {
  let treasury, dao, guardian, user;
  beforeEach(async function () {
    [dao, guardian, user] = await ethers.getSigners();
    const Treasury = await ethers.getContractFactory("Treasury");
    treasury = await Treasury.deploy(dao.address, guardian.address, ethers.parseEther("10"));
    await dao.sendTransaction({ to: await treasury.getAddress(), value: ethers.parseEther("20") });
  });
  it("should accept ETH deposits", async function () {
    const bal = await ethers.provider.getBalance(await treasury.getAddress());
    expect(bal).to.equal(ethers.parseEther("20"));
  });
  it("should enforce daily limit", async function () {
    await treasury.connect(dao).withdraw(user.address, ethers.parseEther("10"));
    await expect(treasury.connect(dao).withdraw(user.address, ethers.parseEther("1"))
    ).to.be.revertedWithCustomError(treasury, "DailyLimitExceeded");
  });
  it("should allow guardian to pause", async function () {
    await treasury.connect(guardian).pause();
    await expect(treasury.connect(dao).withdraw(user.address, ethers.parseEther("1"))).to.be.reverted;
  });
});
