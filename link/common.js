const crypto = require('crypto');
const path = require('path');
const { Client, PrivateKey } = require('@hiero-ledger/sdk');
require('dotenv').config({ path: path.join(__dirname, '..', '.env'), quiet: true });

function hederaClient() {
  const { HEDERA_ACCOUNT_ID, HEDERA_PRIVATE_KEY } = process.env;
  if (!HEDERA_ACCOUNT_ID || !HEDERA_PRIVATE_KEY) throw new Error('Fill in the .env file first');
  const key = PrivateKey.fromStringECDSA(HEDERA_PRIVATE_KEY);
  return { client: Client.forTestnet().setOperator(HEDERA_ACCOUNT_ID, key), key };
}

// Same record => same text => same hash (keys sorted)
function canonical(v) {
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return `[${v.map(canonical).join(',')}]`;
  return `{${Object.keys(v).sort().map((k) => `${JSON.stringify(k)}:${canonical(v[k])}`).join(',')}}`;
}

const sha256 = (record) => crypto.createHash('sha256').update(canonical(record)).digest('hex');

module.exports = { hederaClient, canonical, sha256 };
