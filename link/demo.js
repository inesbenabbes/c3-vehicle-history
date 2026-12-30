// Fabric demo (create, update, read, history) + link: each Fabric tx is anchored on HCS
const crypto = require('crypto');
const { TopicMessageSubmitTransaction } = require('@hiero-ledger/sdk');
const { openContract } = require('./fabric');
const { hederaClient, sha256 } = require('./common');

(async () => {
  const garage = openContract(1);
  const authority = openContract(2);
  const { client } = hederaClient();
  const topicId = process.env.HCS_TOPIC_ID;
  const vin = 'VIN' + Date.now();
  const ownerHash = (name) =>
    crypto.createHash('sha256').update(name + crypto.randomBytes(16).toString('hex')).digest('hex');

  async function submitAndAnchor(who, fn, ...args) {
    const commit = await who.contract.submitAsync(fn, { arguments: args });
    const status = await commit.getStatus();
    if (!status.successful) throw new Error(`${fn} invalidated, code ${status.code}`);
    const record = JSON.parse(Buffer.from(commit.getResult()).toString());
    const message = { fabricTxId: commit.getTransactionId(), sha256: sha256(record) };

    const sent = await new TopicMessageSubmitTransaction()
      .setTopicId(topicId).setMessage(JSON.stringify(message)).execute(client);
    const receipt = await sent.getReceipt(client);
    console.log(`${fn}: block ${status.blockNumber}, fabricTxId ${message.fabricTxId}`);
    console.log(`   HCS sequence ${receipt.topicSequenceNumber}, sha256 ${message.sha256}`);
  }

  console.log('VIN =', vin);
  await submitAndAnchor(authority, 'RegisterVehicle', vin, '10000', ownerHash('owner-1'));
  await submitAndAnchor(garage, 'AddServiceRecord', vin, '15000', 'GARAGE-01');

  try {
    await garage.contract.submitTransaction('AddServiceRecord', vin, '9000', 'GARAGE-01');
  } catch (e) {
    console.log('ROLLBACK REJECTED:', e.details?.[0]?.message || e.message);
  }

  await submitAndAnchor(authority, 'SellVehicle', vin, ownerHash('owner-2'));

  const read = async (fn) => Buffer.from(await garage.contract.evaluateTransaction(fn, vin)).toString();
  console.log('READ   ', await read('ReadVehicle'));
  console.log('HISTORY', await read('GetHistory'));
  console.log(`\nNow run:  node check.js ${vin}`);

  garage.close(); authority.close(); client.close();
})().catch((e) => { console.error(e); process.exit(1); });
