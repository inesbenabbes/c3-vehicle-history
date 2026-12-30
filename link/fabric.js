// Connects to the local test-network with the Fabric Gateway SDK
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const grpc = require('@grpc/grpc-js');
const { connect, signers } = require('@hyperledger/fabric-gateway');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

const NETWORK = process.env.TEST_NETWORK ||
  path.join(process.env.HOME, 'fabric-samples', 'test-network');

const first = (dir) => path.join(dir, fs.readdirSync(dir)[0]);

function openContract(orgNumber) {
  const domain = `org${orgNumber}.example.com`;
  const org = path.join(NETWORK, 'organizations', 'peerOrganizations', domain);
  const msp = path.join(org, 'users', `User1@${domain}`, 'msp');
  const tls = fs.readFileSync(path.join(org, 'peers', `peer0.${domain}`, 'tls', 'ca.crt'));

  const client = new grpc.Client(orgNumber === 1 ? 'localhost:7051' : 'localhost:9051',
    grpc.credentials.createSsl(tls),
    { 'grpc.ssl_target_name_override': `peer0.${domain}` });

  const gateway = connect({
    client,
    identity: { mspId: `Org${orgNumber}MSP`, credentials: fs.readFileSync(first(path.join(msp, 'signcerts'))) },
    signer: signers.newPrivateKeySigner(crypto.createPrivateKey(fs.readFileSync(first(path.join(msp, 'keystore'))))),
  });

  return {
    contract: gateway.getNetwork('mychannel').getContract('vehicle'),
    close: () => { gateway.close(); client.close(); },
  };
}

module.exports = { openContract };
