const express = require('express');
const cors = require('cors');
const path = require('path');

const app = express();
const PORT = 5000;

app.use(cors());
app.use(express.json());
app.use(express.static(path.join(__dirname, 'public')));

const exchangeRates = {
  USDT_USD: 1.0,
  USDT_EUR: 0.92,
  USDT_GBP: 0.79,
  USDT_BTC: 0.0000152,
  USDT_ETH: 0.000312,
  USDT_BNB: 0.00162,
  USDT_NGN: 1620.5,
  USDT_PKR: 278.3,
  USDT_INR: 83.4,
};

const transactions = [];

app.get('/api/rates', (req, res) => {
  const rates = {};
  for (const [pair, rate] of Object.entries(exchangeRates)) {
    const [from, to] = pair.split('_');
    if (!rates[from]) rates[from] = {};
    rates[from][to] = rate;
  }
  res.json({ success: true, rates, updatedAt: new Date().toISOString() });
});

app.post('/api/exchange', (req, res) => {
  const { fromCurrency, toCurrency, amount } = req.body;

  if (!fromCurrency || !toCurrency || !amount || amount <= 0) {
    return res.status(400).json({ success: false, error: 'Invalid exchange parameters' });
  }

  const key = `${fromCurrency}_${toCurrency}`;
  const reverseKey = `${toCurrency}_${fromCurrency}`;

  let rate;
  if (exchangeRates[key]) {
    rate = exchangeRates[key];
  } else if (exchangeRates[reverseKey]) {
    rate = 1 / exchangeRates[reverseKey];
  } else {
    return res.status(400).json({ success: false, error: 'Exchange pair not supported' });
  }

  const convertedAmount = parseFloat((amount * rate).toFixed(8));
  const fee = parseFloat((amount * 0.001).toFixed(8));
  const netAmount = parseFloat((convertedAmount - convertedAmount * 0.001).toFixed(8));

  const transaction = {
    id: `TXN${Date.now()}`,
    fromCurrency,
    toCurrency,
    amount: parseFloat(amount),
    rate,
    convertedAmount,
    fee: parseFloat((convertedAmount * 0.001).toFixed(8)),
    netAmount,
    status: 'completed',
    timestamp: new Date().toISOString(),
  };

  transactions.unshift(transaction);
  if (transactions.length > 50) transactions.pop();

  res.json({ success: true, transaction });
});

app.get('/api/transactions', (req, res) => {
  res.json({ success: true, transactions: transactions.slice(0, 20) });
});

app.get('/api/stats', (req, res) => {
  const totalVolume = transactions.reduce((sum, t) => sum + t.amount, 0);
  const totalTransactions = transactions.length;
  res.json({
    success: true,
    stats: {
      totalVolume: totalVolume.toFixed(2),
      totalTransactions,
      activePairs: Object.keys(exchangeRates).length,
      uptime: '99.98%',
    },
  });
});

app.get('/{*path}', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, '0.0.0.0', () => {
  console.log(`HN Exchange server running on http://0.0.0.0:${PORT}`);
});
