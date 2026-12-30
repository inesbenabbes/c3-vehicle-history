const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("VehicleHistory", () => {
  const vin = "VIN123";
  const owner = ethers.id("owner-1:salt");
  let c, admin, garage, stranger;

  beforeEach(async () => {
    [admin, garage, stranger] = await ethers.getSigners();
    c = await ethers.deployContract("VehicleHistory");
    await c.grantRole(await c.REGISTRAR_ROLE(), admin.address);
    await c.grantRole(await c.INSURER_ROLE(), admin.address);
    await c.grantRole(await c.GARAGE_ROLE(), garage.address);
    await c.registerVehicle(vin, 10000, owner);
  });

  it("records a service and keeps history", async () => {
    await c.connect(garage).addServiceRecord(vin, 15000, "G1");
    expect((await c.getVehicle(vin)).odometerKm).to.equal(15000n);
    expect((await c.getHistory(vin)).length).to.equal(1);
  });

  it("rejects a mileage rollback", async () => {
    await expect(c.connect(garage).addServiceRecord(vin, 9000, "G1"))
      .to.be.revertedWith("Odometer fraud: mileage decreased");
  });

  it("rejects a non-garage", async () => {
    await expect(c.connect(stranger).addServiceRecord(vin, 20000, "G1"))
      .to.be.revertedWithCustomError(c, "AccessControlUnauthorizedAccount");
  });

  it("sells, then WRITTEN_OFF is final", async () => {
    await c.connect(garage).addServiceRecord(vin, 15000, "G1");
    await c.sellVehicle(vin, ethers.id("owner-2:salt"));
    await c.markWrittenOff(vin);
    await expect(c.connect(garage).addServiceRecord(vin, 16000, "G1"))
      .to.be.revertedWith("Vehicle is written off");
  });
});
