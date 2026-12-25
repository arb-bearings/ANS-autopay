// Read-only database capture. Excludes credentials, sessions and provider settings.
const fs = require('node:fs');
const { MongoClient } = require('mongodb');
require('node:dns').setServers(['8.8.8.8', '1.1.1.1']);
process.loadEnvFile('.env.local');
(async () => {
  const client = new MongoClient(process.env.MONGODB_URI, { serverSelectionTimeoutMS: 15000 });
  try {
    await client.connect();
    const output = {};
    for (const [company, name] of [['ARB', process.env.MONGODB_DB || 'auto-payment-reminder'], ['LUB', process.env.MONGODB_DB_LUBRICANTS || 'auto-payment-reminder-lubricants']]) {
      const db = client.db(name);
      const state = await db.collection(process.env.MONGODB_COLLECTION || 'app_state').findOne({ _id: 'primary' }, { projection: { updatedAt: 1, masterContacts: 1, dueRecords: 1, salespersons: 1, reminderLogs: 1, auditLogs: 1, 'users.id': 1, 'users.companyName': 1, 'users.createdAt': 1, 'users.role': 1 } });
      const deliveries = await db.collection('reminder_delivery_results').find({}).toArray();
      output[company] = { state, deliveries };
      console.log(JSON.stringify({ company, updatedAt: state?.updatedAt, counts: Object.fromEntries(['masterContacts','dueRecords','salespersons','reminderLogs','auditLogs'].map(k => [k, state?.[k]?.length || 0])), deliveries: deliveries.length }));
    }
    fs.mkdirSync('tmp/routing-audit', { recursive: true });
    fs.writeFileSync('tmp/routing-audit/snapshot.json', JSON.stringify(output));
  } finally { await client.close(); }
})().catch(e => { console.error(e.name + ': ' + e.message); process.exitCode = 1; });
