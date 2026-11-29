import fs from 'fs';

const LOG = 'mempool_history.jsonl';
const CHAIN = 'chain_110.json';

// ============ ۱. خواندن زنجیره محلی ============
function loadChain() {
  try {
    const data = JSON.parse(fs.readFileSync(CHAIN, 'utf8'));
    return {
      masterAddress: data.masterAddress,
      blockCount: data.blocks.length,
      latestBlock: data.blocks[data.blocks.length - 1],
      txCount: data.transactions.length
    };
  } catch (e) {
    return { error: e.message };
  }
}

// ============ ۲. خواندن تاریخچه ممپول ============
function loadMempoolHistory() {
  try {
    const lines = fs.readFileSync(LOG, 'utf8').trim().split('\n');
    return lines.map(JSON.parse);
  } catch (e) {
    return [];
  }
}

// ============ ۳. دریافت داده زنده ممپول ============
async function fetchLiveMempool() {
  const [m, f] = await Promise.all([
    fetch('https://mempool.space/api/mempool').then(r => r.json()),
    fetch('https://mempool.space/api/v1/fees/recommended').then(r => r.json())
  ]);
  return { mempool: m, fees: f, ts: new Date().toISOString() };
}

// ============ ۴. گزارش جامع ============
async function report() {
  console.log('═══════════════════════════════════════════');
  console.log('📊 داشبورد یکپارچه: زنجیره محلی + ممپول بیت‌کوین');
  console.log('═══════════════════════════════════════════\n');

  // زنجیره محلی
  const chain = loadChain();
  console.log('⛓  زنجیره محلی (chain_110.json):');
  if (chain.error) {
    console.log(`   ❌ خطا: ${chain.error}\n`);
  } else {
    console.log(`   آدرس اصلی: ${chain.masterAddress}`);
    console.log(`   تعداد بلوک: ${chain.blockCount}`);
    console.log(`   تعداد تراکنش: ${chain.txCount}`);
    console.log(`   آخرین بلوک: #${chain.latestBlock.number} (${chain.latestBlock.hash.slice(0, 18)}...)`);
    console.log(`   ماینر: ${chain.latestBlock.miner}\n`);
  }

  // تاریخچه ممپول
  const hist = loadMempoolHistory();
  console.log(`📜 تاریخچه ممپول (${hist.length} رکورد):`);
  if (hist.length === 0) {
    console.log('   (هنوز رکوردی ذخیره نشده)\n');
  } else {
    const last = hist[hist.length - 1];
    console.log(`   آخرین رکورد: ${last.ts}`);
    console.log(`   count=${last.count}  vsize=${last.vsize}  fastest=${last.fastest} sat/vB`);
    console.log(`   بازه: ${hist[0].ts} → ${last.ts}\n`);
  }

  // داده زنده
  console.log('🌐 داده زنده ممپول بیت‌کوین:');
  try {
    const live = await fetchLiveMempool();
    console.log(`   زمان: ${live.ts}`);
    console.log(`   تراکنش‌ها: ${live.mempool.count}`);
    console.log(`   حجم: ${(live.mempool.vsize / 1e6).toFixed(2)} MB`);
    console.log(`   کارمزد پیشنهادی: ${live.fees.fastestFee} sat/vB (سریع)`);
    console.log(`   halfHour=${live.fees.halfHourFee}  hour=${live.fees.hourFee}  economy=${live.fees.economyFee}\n`);
  } catch (e) {
    console.log(`   ❌ خطا: ${e.message}\n`);
  }

  console.log('═══════════════════════════════════════════');
}

report();
