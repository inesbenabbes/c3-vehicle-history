const { ethers } = require("hardhat");
const { address } = require("../deployed.json");

const link = (tx) => `https://hashscan.io/testnet/transaction/${tx.hash}`;

async function main() {
  const c = await ethers.getContractAt("VehicleHistory", address);
  const vin = "VIN" + Date.now();

  let tx = await c.registerVehicle(vin, 10000, ethers.id("owner-1:salt"));
  await tx.wait();
  console.log("CREATE ", link(tx));

  tx = await c.addServiceRecord(vin, 15000, "GARAGE-01");
  const receipt = await tx.wait();
  console.log("UPDATE ", link(tx), "gasUsed:", receipt.gasUsed.toString());

  console.log("READ   ", (await c.getVehicle(vin)).toString());
  console.log("HISTORY", (await c.getHistory(vin)).toString());

  try {
    // staticCall simulates only: shows the revert reason without paying a fee
    await c.addServiceRecord.staticCall(vin, 9000, "GARAGE-01");
  } catch (e) {
    console.log("ROLLBACK REJECTED:", e.reason || e.shortMessage || e.message);
  }
}
main().catch((e) => { console.error(e); process.exit(1); });
