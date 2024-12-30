const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("HopeToken", function () {
  let token, owner, user1;
  beforeEach(async function () {
    [owner, user1] = await ethers.getSigners();
    const Token = await ethers.getContractFactory("HopeToken");
    token = await Token.deploy(owner.address);
  });

  it("should have correct name and symbol", async function () {
    expect(await token.name()).to.equal("HOPE Token");
    expect(await token.symbol()).to.equal("HOPE");
  });

  it("should mint total supply to owner", async function () {
    const total = await token.totalSupply();
    expect(await token.balanceOf(owner.address)).to.equal(total);
  });

  it("should allow transfer", async function () {
    await token.transfer(user1.address, ethers.parseEther("1000"));
    expect(await token.balanceOf(user1.address)).to.equal(ethers.parseEther("1000"));
  });

  it("should burn tokens", async function () {
    await token.burn(ethers.parseEther("100"));
    const bal = await token.balanceOf(owner.address);
    expect(bal).to.be.lt(await token.totalSupply());
  });

  it("should support delegation", async function () {
    await token.delegate(owner.address);
    expect(await token.getVotes(owner.address)).to.be.gt(0);
  });
});
