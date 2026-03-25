let rates = {};

async function fetchRates() {
  try {
    const res = await fetch('/api/rates');
    const data = await res.json();
    if (data.success) {
      rates = data.rates;
      renderRates(data.rates);
    }
  } catch (e) {
    console.error('Failed to fetch rates', e);
  }
}

async function fetchStats() {
  try {
    const res = await fetch('/api/stats');
    const data = await res.json();
    if (data.success) {
      document.getElementById('stat-volume').textContent = '$' + parseFloat(data.stats.totalVolume).toLocaleString();
      document.getElementById('stat-txns').textContent = data.stats.totalTransactions.toLocaleString();
      document.getElementById('stat-uptime').textContent = data.stats.uptime;
    }
  } catch (e) {}
}

async function fetchHistory() {
  try {
    const res = await fetch('/api/transactions');
    const data = await res.json();
    if (data.success) renderHistory(data.transactions);
  } catch (e) {}
}

const currencyInfo = {
  USD: { flag: '🇺🇸', name: 'US Dollar' },
  EUR: { flag: '🇪🇺', name: 'Euro' },
  GBP: { flag: '🇬🇧', name: 'British Pound' },
  BTC: { flag: '₿', name: 'Bitcoin' },
  ETH: { flag: 'Ξ', name: 'Ethereum' },
  BNB: { flag: '🔶', name: 'BNB' },
  NGN: { flag: '🇳🇬', name: 'Naira' },
  PKR: { flag: '🇵🇰', name: 'Pakistani Rupee' },
  INR: { flag: '🇮🇳', name: 'Indian Rupee' },
  USDT: { flag: '💵', name: 'Tether USDT' },
};

function renderRates(ratesData) {
  const list = document.getElementById('rates-list');
  const usdtRates = ratesData.USDT || {};
  const items = Object.entries(usdtRates).map(([currency, rate]) => {
    const info = currencyInfo[currency] || { flag: '💱', name: currency };
    return `
      <div class="rate-item">
        <div class="rate-pair">
          <span class="rate-flag">${info.flag}</span>
          <span>USDT → ${currency}</span>
        </div>
        <div>
          <div class="rate-value">${parseFloat(rate).toPrecision(6)}</div>
        </div>
      </div>`;
  }).join('');
  list.innerHTML = items || '<div class="loading">No rates available</div>';
}

function renderHistory(transactions) {
  const tbody = document.getElementById('history-tbody');
  if (!transactions.length) {
    tbody.innerHTML = '<tr><td colspan="7" class="empty-state">No transactions yet. Make your first exchange!</td></tr>';
    return;
  }
  tbody.innerHTML = transactions.map(t => `
    <tr>
      <td class="txn-id">${t.id}</td>
      <td>${t.fromCurrency}</td>
      <td>${t.toCurrency}</td>
      <td>${parseFloat(t.amount).toLocaleString(undefined, {maximumFractionDigits: 8})}</td>
      <td>${parseFloat(t.netAmount).toLocaleString(undefined, {maximumFractionDigits: 8})}</td>
      <td><span class="status-badge">${t.status}</span></td>
      <td>${new Date(t.timestamp).toLocaleTimeString()}</td>
    </tr>`).join('');
}

function calculateExchange() {
  const from = document.getElementById('from-currency').value;
  const to = document.getElementById('to-currency').value;
  const amount = parseFloat(document.getElementById('from-amount').value);

  if (!amount || amount <= 0) {
    document.getElementById('to-amount').value = '';
    document.getElementById('exchange-details').style.display = 'none';
    return;
  }

  let rate;
  if (rates[from] && rates[from][to]) {
    rate = rates[from][to];
  } else if (rates[to] && rates[to][from]) {
    rate = 1 / rates[to][from];
  } else {
    document.getElementById('to-amount').value = 'N/A';
    document.getElementById('exchange-details').style.display = 'none';
    return;
  }

  const converted = amount * rate;
  const fee = converted * 0.001;
  const net = converted - fee;

  document.getElementById('to-amount').value = net.toPrecision(6);
  document.getElementById('exchange-details').style.display = 'block';
  document.getElementById('detail-rate').textContent = `1 ${from} = ${rate.toPrecision(6)} ${to}`;
  document.getElementById('detail-fee').textContent = `${fee.toPrecision(4)} ${to}`;
  document.getElementById('detail-receive').textContent = `${net.toPrecision(6)} ${to}`;
}

async function doExchange() {
  const from = document.getElementById('from-currency').value;
  const to = document.getElementById('to-currency').value;
  const amount = parseFloat(document.getElementById('from-amount').value);
  const btn = document.getElementById('exchange-btn');
  const successMsg = document.getElementById('success-message');

  if (!amount || amount <= 0) return;

  btn.disabled = true;
  btn.textContent = 'Processing...';
  successMsg.style.display = 'none';

  try {
    const res = await fetch('/api/exchange', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ fromCurrency: from, toCurrency: to, amount }),
    });
    const data = await res.json();

    if (data.success) {
      document.getElementById('success-txn-id').textContent = `Transaction ID: ${data.transaction.id}`;
      successMsg.style.display = 'flex';
      document.getElementById('from-amount').value = '';
      document.getElementById('to-amount').value = '';
      document.getElementById('exchange-details').style.display = 'none';
      fetchStats();
      fetchHistory();
    } else {
      alert('Exchange failed: ' + data.error);
    }
  } catch (e) {
    alert('Exchange failed. Please try again.');
  } finally {
    btn.disabled = false;
    btn.textContent = 'Exchange Now';
  }
}

document.addEventListener('DOMContentLoaded', () => {
  fetchRates();
  fetchStats();
  fetchHistory();

  document.getElementById('from-amount').addEventListener('input', calculateExchange);
  document.getElementById('from-currency').addEventListener('change', calculateExchange);
  document.getElementById('to-currency').addEventListener('change', calculateExchange);
  document.getElementById('exchange-btn').addEventListener('click', doExchange);
  document.getElementById('refresh-btn').addEventListener('click', fetchHistory);

  document.getElementById('swap-btn').addEventListener('click', () => {
    const fromSel = document.getElementById('from-currency');
    const toSel = document.getElementById('to-currency');
    const tmp = fromSel.value;
    fromSel.value = toSel.value;
    toSel.value = tmp;
    calculateExchange();
  });

  setInterval(fetchRates, 30000);
  setInterval(fetchStats, 10000);
});
