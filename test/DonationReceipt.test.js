const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("DonationReceipt", function () {
  let receipt, admin, donor;
  beforeEach(async function () {
    [admin, donor] = await ethers.getSigners();
    const Receipt = await ethers.getContractFactory("DonationReceipt");
    receipt = await Receipt.deploy(admin.address);
  });

  it("should record donations", async function () {
    await receipt.recordDonation(donor.address, ethers.parseEther("0.5"));
    expect(await receipt.totalDonated(donor.address)).to.equal(ethers.parseEther("0.5"));
  });

  it("should mint tier NFT when threshold reached", async function () {
    await receipt.recordDonation(donor.address, ethers.parseEther("0.1"));
    expect(await receipt.balanceOf(donor.address, 1)).to.equal(1);
  });

  it("should not re-mint same tier on additional donations", async function () {
    await receipt.recordDonation(donor.address, ethers.parseEther("0.1"));
    await receipt.recordDonation(donor.address, ethers.parseEther("0.05"));
    expect(await receipt.balanceOf(donor.address, 1)).to.equal(1);
  });

  it("should block transfers (soulbound)", async function () {
    await receipt.recordDonation(donor.address, ethers.parseEther("0.1"));
    await expect(receipt.connect(donor).safeTransferFrom(donor.address, admin.address, 1, 1, "0x")).to.be.reverted;
  });
});
