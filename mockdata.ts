export const sampleAccountStatus = {
  connected: true,
  accountBalance: 250.32,
  equity: 248.19,
  margin: 12.3,
  dailyDrawdownPct: 6.2,
  activeSymbols: ['US30','XAUUSD','NASDAQ']
} as const;
export const sampleOpenTrades = [
  { id: 'a1b2c3', symbol: 'XAUUSD', side: 'buy', lots: 0.01, entry_price: 1966.01, sl:1964.5, tp:1969.0, timestamp: '2025-10-08T12:34:56Z' },
  { id: 'b2c3d4', symbol: 'US30', side: 'sell', lots: 0.01, entry_price: 40325.5, sl:40350, tp:40290, timestamp: '2025-10-08T12:40:00Z' }
];
