// Recomputes the hash of every Fabric record and compares it with the HCS anchor.
// Add --tamper to simulate someone changing the mileage in a copy of the data.
const { openContract } = require('./fabric');
const { sha256 } = require('./common');

async function readTopic(topicId) {
  let url = `/api/v1/topics/${topicId}/messages?limit=100`;
  const anchors = new Map();
  while (url) {
    const res = await fetch('https://testnet.mirrornode.hedera.com' + url);
    if (!res.ok) throw new Error(`Mirror node error ${res.status}`);
    const data = await res.json();
    for (const m of data.messages) {
      try {
        const body = JSON.parse(Buffer.from(m.message, 'base64').toString());
        anchors.set(body.fabricTxId, { ...body, seq: m.sequence_number, time: m.consensus_timestamp });
      } catch { /* not one of our messages */ }
    }
    url = data.links?.next;
  }
  return anchors;
}

(async () => {
  const vin = process.argv[2];
  if (!vin) throw new Error('Usage: node check.js <VIN> [--tamper]');
  const { contract, close } = openContract(1);
  const history = JSON.parse(Buffer.from(await contract.evaluateTransaction('GetHistory', vin)).toString());
  close();
  const anchors = await readTopic(process.env.HCS_TOPIC_ID);

  for (const { txId, value } of history) {
    if (process.argv.includes('--tamper')) value.odometerKm -= 1;
    const anchor = anchors.get(txId);
    const result = !anchor ? 'NOT ANCHORED' : anchor.sha256 === sha256(value) ? 'MATCH' : 'MISMATCH (data changed)';
    console.log(`${value.status.padEnd(11)} ${value.odometerKm} km  tx ${txId.slice(0, 12)}...  ${result}` +
      (anchor ? `  (seq ${anchor.seq}, consensus ${anchor.time})` : ''));
  }
})().catch((e) => { console.error(e); process.exit(1); });
