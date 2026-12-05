import fs from 'fs';

// ============ تنظیمات ============
const BITCOIN_API = 'https://mempool.space/api';
const EVM_RPC = 'http://127.0.0.1:7545'; // Ganache محلی
const HISTORY = 'mempool_history.jsonl';
const CHAIN = 'chain_110.json';
const OUT = 'bridge_output.json';

// ============ ۱. داده زنده بیت‌کوین ============
async function bitcoinLive() {
  try {
    const [m, f] = await Promise.all([
      fetch(`${BITCOIN_API}/mempool`).then(r => r.json()),
      fetch(`${BITCOIN_API}/v1/fees/recommended`).then(r => r.json())
    ]);
    return {
      count: m.count,
      vsize: m.vsize,
      totalFee: m.total_fee,
      fees: {
        fastest: f.fastestFee,
        halfHour: f.halfHourFee,
        hour: f.hourFee,
        economy: f.economyFee
      }
    };
  } catch (e) {
    return { error: e.message };
  }
}

// ============ ۲. زنجیره محلی EVM ============
function evmChain() {
  try {
    const c = JSON.parse(fs.readFileSync(CHAIN, 'utf8'));
    const last = c.blocks[c.blocks.length - 1];
    return {
      masterAddress: c.masterAddress,
      blocks: c.blocks.length,
      txs: c.transactions.length,
      lastBlock: { number: last.number, hash: last.hash, miner: last.miner }
    };
  } catch (e) {
    return { error: e.message };
  }
}

// ============ ۳. فرمت استاندارد ارسال ============
function sendFormat(signedHex) {
  return {
    jsonrpc: '2.0',
    method: 'eth_sendRawTransaction',
    params: [signedHex],
    id: 1
  };
}

// ============ ۴. فرمت استاندارد دریافت ============
function receiveFormat(method, params = []) {
  return { jsonrpc: '2.0', method, params, id: 1 };
}

// ============ ۵. خروجی نهایی ============
async function main() {
  console.log('═══════════════════════════════════════════');
  console.log('🌉 پل یکپارچه: ممپول بیت‌کوین + زنجیره EVM');
  console.log('═══════════════════════════════════════════\n');

  // بیت‌کوین
  console.log('🌐 بیت‌کوین (زنده):');
  const btc = await bitcoinLive();
  if (btc.error) console.log(`   ❌ ${btc.error}`);
  else {
    console.log(`   count=${btc.count}  vsize=${(btc.vsize/1e6).toFixed(2)} MB`);
    console.log(`   fees: fastest=${btc.fees.fastest}  halfHour=${btc.fees.halfHour}  hour=${btc.fees.hour}  economy=${btc.fees.economy} sat/vB`);
  }

  // زنجیره EVM
  console.log('\n⛓  زنجیره EVM محلی:');
  const evm = evmChain();
  if (evm.error) console.log(`   ❌ ${evm.error}`);
  else {
    console.log(`   masterAddress: ${evm.masterAddress}`);
    console.log(`   blocks=${evm.blocks}  txs=${evm.txs}`);
    console.log(`   lastBlock: #${evm.lastBlock.number} (${evm.lastBlock.hash.slice(0,18)}...)`);
  }

  // تاریخچه
  console.log('\n📜 تاریخچه ممپول:');
  try {
    const lines = fs.readFileSync(HISTORY, 'utf8').trim().split('\n');
    console.log(`   ${lines.length} رکورد ذخیره شده`);
    const last = JSON.parse(lines[lines.length - 1]);
    console.log(`   آخرین: ${last.ts}  count=${last.count}  fastest=${last.fastest}`);
  } catch { console.log('   (خالی)'); }

  // فرمت‌های استاندارد
  console.log('\n📤 فرمت ارسال (eth_sendRawTransaction):');
  console.log(JSON.stringify(sendFormat('0x...SIGNED_HEX...'), null, 2));

  console.log('\n📥 فرمت دریافت (نمونه‌ها):');
  console.log('   موجودی:', JSON.stringify(receiveFormat('eth_getBalance', [evm.masterAddress || '0x...', 'latest'])));
  console.log('   رسید:', JSON.stringify(receiveFormat('eth_getTransactionReceipt', ['0x...TXHASH...'])));
  console.log('   بلوک:', JSON.stringify(receiveFormat('eth_blockNumber')));

  // ذخیره خروجی
  const out = {
    ts: new Date().toISOString(),
    bitcoin: btc,
    evm: evm,
    formats: {
      send: sendFormat('0x...'),
      receive: receiveFormat('eth_blockNumber')
    }
  };
  fs.writeFileSync(OUT, JSON.stringify(out, null, 2));
  console.log(`\n✅ خروجی ذخیره شد: ${OUT}`);
  console.log('═══════════════════════════════════════════');
}

main();
