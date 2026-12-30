const { ethers } = require("hardhat");
const { address } = require("../deployed.json");
async function main() {
  const c = await ethers.getContractAt("VehicleHistory", address);
  const vin = "TIME" + Date.now();
  await (await c.registerVehicle(vin, 10000, ethers.id("owner:salt"))).wait();
  for (const km of [15000, 16000, 17000]) {
    const start = Date.now();
    await (await c.addServiceRecord(vin, km, "GARAGE-01")).wait();
    console.log(km, "km:", (Date.now() - start) / 1000, "s");
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
