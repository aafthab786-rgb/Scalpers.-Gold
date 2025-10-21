import express from 'express';
import cors from 'cors';
import { createServer } from 'http';
import { WebSocketServer } from 'ws';
import { sampleOpenTrades, sampleAccountStatus } from './mockdata';
import { stringify } from 'csv-stringify';
const app = express();
app.use(cors());
app.use(express.json());
const httpServer = createServer(app);
const wss = new WebSocketServer({ server: httpServer, path: '/ws' });
// In-memory trades
let openTrades = [...sampleOpenTrades];
let nextId = openTrades.length + 1;
// REST endpoints (simplified/no auth)
app.post('/auth/login', (req, res) => {
  res.json({ accessToken: 'mock-token', refreshToken: 'mock-refresh', expiresIn: 3600 });
});
app.post('/auth/refresh', (req, res) => {
  res.json({ accessToken: 'mock-token', refreshToken: 'mock-refresh', expiresIn: 3600 });
});
app.get('/account/status', (req, res) => {
  res.json(sampleAccountStatus);
});
app.get('/config', (req, res) => {
  res.json({ autoMode: true, fixedLot: 0.01, riskPct:1.0, maxDailyDrawdown:20.0, enabledSymbols:['US30','XAUUSD'] });
});
app.post('/config', (req, res) => {
  console.log('Config update', req.body);
  res.json({ success:true, message:'Config updated' });
});
app.get('/trades/open', (req, res) => {
  res.json(openTrades);
});
app.get('/trades/history', (req, res) => {
  // return closed trades - for demo return empty
  res.json([]);
});
app.post('/command/start', (req, res) => {
  res.status(202).json({ success:true, message:'Start command accepted' });
  broadcast({ type: 'status_update', payload: { running: true } });
});
app.post('/command/stop', (req, res) => {
  res.status(202).json({ success:true, message:'Stop command accepted' });
  broadcast({ type: 'status_update', payload: { running: false } });
});
app.post('/command/force_close', (req, res) => {
  openTrades = [];
  res.status(202).json({ success:true, message:'Force-close queued' });
  broadcast({ type:'alert', payload:{ type:'force_close', message:'All trades closed by user' } });
  broadcast({ type:'trade_closed', payload: {} });
});
app.post('/command/close_trade', (req, res) => {
  const { trade_id } = req.body;
  const idx = openTrades.findIndex(t => t.id === trade_id);
  if(idx === -1) return res.status(404).json({ error:'not_found', message:'Trade not found' });
  const trade = openTrades.splice(idx,1)[0];
  res.json({ success:true, message:'Trade close queued' });
  broadcast({ type:'trade_closed', payload: trade });
});
app.post('/command/set_lot', (req, res) => {
  console.log('Set lot', req.body);
  res.json({ success:true, message:'Lot updated' });
});
app.get('/exports/trades.csv', (req, res) => {
  const records = openTrades.map(t => [t.id,t.symbol,t.side,t.lots,t.entry_price,t.sl,t.tp,t.timestamp]);
  res.setHeader('Content-Type','text/csv');
  stringify(records, { header: true, columns: ['id','symbol','side','lots','entry_price','sl','tp','timestamp'] }).pipe(res);
});
app.post('/devices/register', (req, res) => {
  console.log('Device register', req.body);
  res.status(201).json({ success:true, message:'Device registered' });
});
// WebSocket broadcast helper
function broadcast(msg: any) {
  const raw = JSON.stringify(msg);
  wss.clients.forEach(client => {
    if(client.readyState === 1) client.send(raw);
  });
}
// On ws connection, send initial status and sample events periodically
wss.on('connection', (ws) => {
  console.log('ws connected');
  ws.send(JSON.stringify({ type:'status_update', payload: { connected:true, accountBalance:250.32, equity:248.19, dailyDrawdownPct:6.2, activeSymbols:['US30','XAUUSD'] } }));
});
// Periodic mock event generator
setInterval(() => {
  if(openTrades.length < 3) {
    const newTrade = { id: 'trade-'+(nextId++), symbol: 'XAUUSD', side: 'buy', lots: 0.01, entry_price: 1966.0 + Math.random()*2, sl:1964.5, tp:1969.0, timestamp: new Date().toISOString() };
    openTrades.push(newTrade);
    broadcast({ type:'trade_opened', payload: newTrade });
  } else {
    // update random trade pnl
    const idx = Math.floor(Math.random()*openTrades.length);
    const t = openTrades[idx];
    t.entry_price = t.entry_price; // no-op to simulate update
    broadcast({ type:'trade_updated', payload: t });
  }
}, 5000);
const PORT = process.env.PORT ? parseInt(process.env.PORT) : 4000;
httpServer.listen(PORT, () => console.log(`Server running on http://localhost:${PORT}`));
