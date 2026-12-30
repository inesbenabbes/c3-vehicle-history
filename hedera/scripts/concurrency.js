// Track C observation: 5 concurrent updates of the same vehicle.
// 5 different accounts are used so that account nonces do not interfere.
const { ethers } = require("hardhat");
const { address } = require("../deployed.json");

async function main() {
  const [admin] = await ethers.getSigners();
  const c = await ethers.getContractAt("VehicleHistory", address);
  const vin = "VIN" + Date.now();
  await (await c.registerVehicle(vin, 10000, ethers.id("owner-1:salt"))).wait();

  const garages = [];
  for (let i = 0; i < 5; i++) {
    const w = ethers.Wallet.createRandom().connect(ethers.provider);
    await (await admin.sendTransaction({ to: w.address, value: ethers.parseEther("5") })).wait();
    await (await c.grantRole(await c.GARAGE_ROLE(), w.address)).wait();
    garages.push(w);
    console.log("garage", i + 1, "ready");
  }

  // Same km for all 5, so the business rule cannot be the reason of a failure
  const results = await Promise.allSettled(garages.map(async (w, i) => {
    const tx = await c.connect(w).addServiceRecord(vin, 20000, `GARAGE-0${i + 1}`, { gasLimit: 500000 });
    return tx.wait();
  }));

  results.forEach((r, i) =>
    console.log(i + 1, r.status === "fulfilled" ? `OK block ${r.value.blockNumber} ${r.value.hash}` : `FAILED ${r.reason.shortMessage || r.reason.message}`));
  console.log("Succeeded:", results.filter((r) => r.status === "fulfilled").length, "/ 5");
  console.log("Records on-chain:", (await c.getHistory(vin)).length);
}
main().catch((e) => { console.error(e); process.exit(1); });
