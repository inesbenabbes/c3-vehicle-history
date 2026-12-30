const { TopicCreateTransaction } = require('@hiero-ledger/sdk');
const { hederaClient } = require('./common');

(async () => {
  const { client, key } = hederaClient();
  const tx = await new TopicCreateTransaction()
    .setTopicMemo('C3 vehicle history anchors')
    .setSubmitKey(key.publicKey) // only we can write on this topic
    .execute(client);
  const { topicId } = await tx.getReceipt(client);
  console.log(`Add to .env ->  HCS_TOPIC_ID=${topicId}`);
  console.log(`https://hashscan.io/testnet/topic/${topicId}`);
  client.close();
})().catch((e) => { console.error(e); process.exit(1); });
