const fs = require("fs");
const { ethers } = require("hardhat");

async function main() {
  const [admin] = await ethers.getSigners();
  const c = await ethers.deployContract("VehicleHistory");
  await c.waitForDeployment();
  const address = await c.getAddress();
  console.log("Contract:", `https://hashscan.io/testnet/contract/${address}`);

  // For the demo, one account holds the three roles
  for (const role of ["REGISTRAR_ROLE", "GARAGE_ROLE", "INSURER_ROLE"]) {
    await (await c.grantRole(await c[role](), admin.address)).wait();
  }
  fs.writeFileSync("deployed.json", JSON.stringify({ address }));
}
main().catch((e) => { console.error(e); process.exit(1); });
