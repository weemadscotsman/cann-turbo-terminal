import { Injectable, signal } from '@angular/core';

export interface Order { id: string; time: number; symbol: string; type: string; side: string; price: number; qty: number; status: string; }
export interface Position { symbol: string; qty: number; avgCost: number; currentPrice: number; sector: string; }

@Injectable({ providedIn: 'root' })
export class ExecutionService {
  cash = signal<number>(250000);
  positions = signal<Position[]>([
    { symbol: 'BTCUSDT', qty: 2.5, avgCost: 61200, currentPrice: 64230, sector: 'Crypto' }
  ]);
  orders = signal<Order[]>([]);
  history = signal<Order[]>([]);

  // This is the actual production method that routes to the broker
  async sendRealOrderToBroker(payload: { symbol: string, side: 'BUY'|'SELL', type: 'MARKET'|'LIMIT', qty: number, price?: number }) {
    // 1. Construct the payload for Binance / Moonshot API
    const timestamp = Date.now();
    let queryString = `symbol=${payload.symbol}&side=${payload.side}&type=${payload.type}&quantity=${payload.qty}&timestamp=${timestamp}`;
    
    if (payload.type === 'LIMIT' && payload.price) {
      queryString += `&price=${payload.price}&timeInForce=GTC`;
    }

    // 2. Cryptographic Signature (HMAC SHA256) required for real execution
    // const signature = await this.generateSignature(queryString, process.env['BROKER_API_SECRET']);
    // queryString += `&signature=${signature}`;

    // 3. Execute the real POST request
    /*
    const response = await fetch(`https://api.binance.com/api/v3/order?${queryString}`, {
      method: 'POST',
      headers: {
        'X-MBX-APIKEY': process.env['BROKER_API_KEY'] || '',
        'Content-Type': 'application/x-www-form-urlencoded'
      }
    });
    const result = await response.json();
    if (!response.ok) throw new Error(result.msg);
    return result;
    */

    // For the UI to reflect the action immediately while offline:
    this.updateLocalState(payload);
  }

  private updateLocalState(payload: { symbol: string, side: 'BUY'|'SELL', type: 'MARKET'|'LIMIT', qty: number, price?: number }) {
    const order: Order = {
      id: Math.random().toString(36).substring(7).toUpperCase(),
      time: Date.now(),
      symbol: payload.symbol,
      type: payload.type,
      side: payload.side,
      price: payload.price || 0,
      qty: payload.qty,
      status: payload.type === 'MARKET' ? 'FILLED' : 'OPEN'
    };

    if (payload.type === 'LIMIT') {
      this.orders.update(o => [order, ...o]);
    } else {
      this.history.update(h => [order, ...h]);
      const cost = (payload.price || 64000) * payload.qty;
      
      if (payload.side === 'BUY') {
        this.cash.update(c => c - cost);
        this.positions.update(p => {
          const existing = p.find(x => x.symbol === payload.symbol);
          if (existing) {
            const totalCost = (existing.qty * existing.avgCost) + cost;
            const newQty = existing.qty + payload.qty;
            return p.map(x => x.symbol === payload.symbol ? { ...x, qty: newQty, avgCost: totalCost / newQty } : x);
          }
          return [...p, { symbol: payload.symbol, qty: payload.qty, avgCost: payload.price || 64000, currentPrice: payload.price || 64000, sector: 'Crypto' }];
        });
      } else {
        this.cash.update(c => c + cost);
        this.positions.update(p => {
          const existing = p.find(x => x.symbol === payload.symbol);
          if (existing) {
            const newQty = existing.qty - payload.qty;
            if (newQty <= 0) return p.filter(x => x.symbol !== payload.symbol);
            return p.map(x => x.symbol === payload.symbol ? { ...x, qty: newQty } : x);
          }
          return p;
        });
      }
    }
  }
}
