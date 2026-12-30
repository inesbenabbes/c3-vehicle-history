require("@nomicfoundation/hardhat-toolbox");
require("dotenv").config({ path: "../.env", quiet: true });

const key = process.env.HEDERA_PRIVATE_KEY;

module.exports = {
  solidity: { version: "0.8.28", settings: { optimizer: { enabled: true, runs: 200 }, evmVersion: "cancun" } },
  networks: {
    testnet: {
      url: "https://testnet.hashio.io/api",
      chainId: 296,
      accounts: key ? [key] : [],
    },
  },
};
