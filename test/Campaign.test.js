const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("Campaign", function () {
  let campaign, creator, donor1, donor2;
  beforeEach(async function () {
    [creator, donor1, donor2] = await ethers.getSigners();
    const Campaign = await ethers.getContractFactory("Campaign");
    campaign = await Campaign.deploy(creator.address, ethers.parseEther("10"), Math.floor(Date.now()/1000) + 86400*30, "ipfs://test");
  });
  it("should accept donations", async function () {
    await campaign.connect(donor1).donate({ value: ethers.parseEther("1") });
    expect(await campaign.totalRaised()).to.equal(ethers.parseEther("1"));
  });
  it("should emit CampaignCancelled event", async function () {
    await expect(campaign.connect(creator).cancel()).to.emit(campaign, "CampaignCancelled");
  });
  it("should reject duplicate cancel", async function () {
    await campaign.connect(creator).cancel();
    await expect(campaign.connect(creator).cancel()).to.be.reverted;
  });
  it("should reject zero donation", async function () {
    await expect(campaign.connect(donor1).donate({ value: 0 })).to.be.reverted;
  });
  it("should track donors", async function () {
    await campaign.connect(donor1).donate({ value: ethers.parseEther("0.5") });
    await campaign.connect(donor2).donate({ value: ethers.parseEther("0.3") });
    expect(await campaign.getDonorCount()).to.equal(2);
  });
  it("should allow refund after cancel", async function () {
    await campaign.connect(donor1).donate({ value: ethers.parseEther("5") });
    await campaign.connect(creator).cancel();
    await campaign.connect(donor1).claimRefund();
  });
});
