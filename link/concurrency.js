// Track C observation on Fabric: 5 concurrent updates of the same vehicle
const { openContract } = require('./fabric');

(async () => {
  const garage = openContract(1);
  const authority = openContract(2);
  const vin = 'VIN' + Date.now();
  await authority.contract.submitTransaction('RegisterVehicle', vin, '10000', 'owner-hash-demo');

  const results = await Promise.allSettled([1, 2, 3, 4, 5].map(async (i) => {
    const commit = await garage.contract.submitAsync('AddServiceRecord',
      { arguments: [vin, '20000', `GARAGE-0${i}`] });
    return commit.getStatus();
  }));

  let ok = 0;
  results.forEach((r, i) => {
    if (r.status === 'rejected') return console.log(i + 1, 'FAILED', r.reason.message);
    const s = r.value;
    if (s.successful) ok++;
    console.log(i + 1, s.successful ? 'VALID' : `INVALID code ${s.code} (11 = MVCC_READ_CONFLICT)`, 'block', String(s.blockNumber));
  });
  console.log('Succeeded:', ok, '/ 5');
  garage.close(); authority.close();
})().catch((e) => { console.error(e); process.exit(1); });
