# C3 — Used-car history ledger against odometer fraud
Team: bentarraze marwa (R1 + R3), benabbes ines (R2 + R4)

## Folders
- chaincode/  Fabric chaincode (JavaScript), adapted from asset-transfer-basic
- hedera/     Solidity contract, tests, testnet scripts (Hardhat)
- link/       Fabric demo, HCS anchoring, check and concurrency scripts

## Run
1. Copy .env.example to .env and fill it in.
2. Fabric:  cp -r chaincode ~/fabric-samples/vehicle-chaincode
            cd ~/fabric-samples/test-network
            ./network.sh up createChannel
            ./network.sh deployCC -ccn vehicle -ccp ../vehicle-chaincode -ccl javascript
3. Hedera:  cd hedera && npm install && npm test && npm run deploy && npm run demo && npm run concurrency
4. Link:    cd link && npm install && node createTopic.js   (put HCS_TOPIC_ID in .env)
            node demo.js && node check.js <VIN> && node check.js <VIN> --tamper
            node concurrency.js
