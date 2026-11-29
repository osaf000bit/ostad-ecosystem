import fs from 'fs';

const LOG = 'mempool_history.jsonl';
const INTERVAL = 30000; // 30 ثانیه

async function poll() {
  try {
    const [m, f] = await Promise.all([
      fetch('https://mempool.space/api/mempool').then(r => r.json()),
      fetch('https://mempool.space/api/v1/fees/recommended').then(r => r.json())
    ]);

    const rec = {
      ts: new Date().toISOString(),
      count: m.count,
      vsize: m.vsize,
      totalFee: m.total_fee,
      fastest: f.fastestFee,
      halfHour: f.halfHourFee,
      hour: f.hourFee,
      economy: f.economyFee
    };

    fs.appendFileSync(LOG, JSON.stringify(rec) + '\n');
    console.log(`[${rec.ts}] count=${rec.count} vsize=${rec.vsize} fast=${rec.fastest} sat/vB`);
  } catch (e) {
    console.error('❌', e.message);
  }
}

poll();
setInterval(poll, INTERVAL);

