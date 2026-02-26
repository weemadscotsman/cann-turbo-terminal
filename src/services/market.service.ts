import { Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { webSocket } from 'rxjs/webSocket';
import { map } from 'rxjs/operators';

export interface Candle { time: number; open: number; high: number; low: number; close: number; }

@Injectable({ providedIn: 'root' })
export class MarketService {
  
  async getHistoricalKlines(symbol: string, interval: string): Promise<Candle[]> {
    const res = await fetch(`https://api.binance.com/api/v3/klines?symbol=${symbol}&interval=${interval}&limit=1000`);
    const data = await res.json();
    return data.map((d: any) => ({
      time: d[0] / 1000,
      open: parseFloat(d[1]),
      high: parseFloat(d[2]),
      low: parseFloat(d[3]),
      close: parseFloat(d[4])
    }));
  }

  getKlineStream(symbol: string, interval: string): Observable<Candle> {
    return webSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@kline_${interval}`).pipe(
      map((msg: any) => ({
        time: msg.k.t / 1000,
        open: parseFloat(msg.k.o),
        high: parseFloat(msg.k.h),
        low: parseFloat(msg.k.l),
        close: parseFloat(msg.k.c)
      }))
    );
  }

  getOrderBookStream(symbol: string): Observable<{bids: string[][], asks: string[][]}> {
    return webSocket(`wss://stream.binance.com:9443/ws/${symbol.toLowerCase()}@depth20@100ms`);
  }

  getTickerStream(): Observable<any[]> {
    return webSocket('wss://stream.binance.com:9443/ws/!miniTicker@arr');
  }
}
