const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("CampaignFactory", function () {
  let factory, owner, treasury, user;
  beforeEach(async function () {
    [owner, treasury, user] = await ethers.getSigners();
    const Factory = await ethers.getContractFactory("CampaignFactory");
    factory = await Factory.deploy(owner.address, treasury.address, 50);
  });

  it("should create a campaign", async function () {
    const tx = await factory.connect(user).createCampaign(ethers.parseEther("10"), Math.floor(Date.now()/1000) + 86400*30, "ipfs://test");
    await tx.wait();
    expect(await factory.getCampaignCount()).to.equal(1);
  });
});
