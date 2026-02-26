import { Component, ChangeDetectionStrategy, OnInit, OnDestroy, signal } from '@angular/core';
import { MarketService } from '../services/market.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

interface OrderLevel { price: number; size: number; total: number; percent: number; }

@Component({
  selector: 'app-order-book',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-[#050505] text-xs font-mono">
      <div class="p-3 border-b border-slate-800/50 font-sans font-semibold text-slate-300 uppercase tracking-wider text-[10px] shadow-sm flex justify-between">
        <span>Order Book (BTC/USDT)</span>
        <span class="text-emerald-400 flex items-center"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse"></span>LIVE</span>
      </div>
      <div class="flex-1 overflow-hidden flex flex-col">
        <div class="flex px-3 py-2 text-slate-500 border-b border-slate-800/30 bg-[#020617]">
          <div class="flex-1">Price</div>
          <div class="flex-1 text-right">Size</div>
          <div class="flex-1 text-right">Total</div>
        </div>
        
        <!-- Asks (Red) -->
        <div class="flex-1 overflow-hidden flex flex-col-reverse bg-[#020617]">
          @for (ask of asks(); track ask.price) {
            <div class="flex px-3 py-0.5 hover:bg-slate-800/50 cursor-pointer relative group">
              <div class="absolute right-0 top-0 bottom-0 bg-rose-500/10 transition-all" [style.width.%]="ask.percent"></div>
              <div class="flex-1 text-rose-500 z-10">{{ ask.price | number:'1.2-2' }}</div>
              <div class="flex-1 text-right text-slate-300 z-10">{{ ask.size | number:'1.4-4' }}</div>
              <div class="flex-1 text-right text-slate-500 z-10">{{ ask.total | number:'1.2-2' }}</div>
            </div>
          }
        </div>
        
        <!-- Spread -->
        <div class="py-2.5 px-3 border-y border-slate-800/50 flex justify-between items-center bg-[#050505] shadow-inner">
          <span class="text-emerald-400 text-lg font-bold tracking-tight">{{ currentPrice() | number:'1.2-2' }}</span>
          <span class="text-slate-500 text-[10px]">Spread: {{ spread() | number:'1.2-2' }}</span>
        </div>

        <!-- Bids (Green) -->
        <div class="flex-1 overflow-hidden bg-[#020617]">
          @for (bid of bids(); track bid.price) {
            <div class="flex px-3 py-0.5 hover:bg-slate-800/50 cursor-pointer relative group">
              <div class="absolute right-0 top-0 bottom-0 bg-emerald-500/10 transition-all" [style.width.%]="bid.percent"></div>
              <div class="flex-1 text-emerald-400 z-10">{{ bid.price | number:'1.2-2' }}</div>
              <div class="flex-1 text-right text-slate-300 z-10">{{ bid.size | number:'1.4-4' }}</div>
              <div class="flex-1 text-right text-slate-500 z-10">{{ bid.total | number:'1.2-2' }}</div>
            </div>
          }
        </div>
      </div>
    </div>
  `
})
export class OrderBookComponent implements OnInit, OnDestroy {
  asks = signal<OrderLevel[]>([]);
  bids = signal<OrderLevel[]>([]);
  currentPrice = signal<number>(0);
  spread = signal<number>(0);
  
  private sub: Subscription | null = null;

  constructor(private market: MarketService) {}

  ngOnInit() {
    this.sub = this.market.getOrderBookStream('BTCUSDT').subscribe({
      next: (data) => {
        if (!data.bids || !data.asks) return;
        
        let bidTotal = 0;
        const parsedBids = data.bids.slice(0, 15).map(b => {
          const price = parseFloat(b[0]);
          const size = parseFloat(b[1]);
          bidTotal += size;
          return { price, size, total: bidTotal, percent: 0 };
        });

        let askTotal = 0;
        const parsedAsks = data.asks.slice(0, 15).map(a => {
          const price = parseFloat(a[0]);
          const size = parseFloat(a[1]);
          askTotal += size;
          return { price, size, total: askTotal, percent: 0 };
        });

        // Calculate percentages for depth bars
        const maxTotal = Math.max(bidTotal, askTotal);
        parsedBids.forEach(b => b.percent = (b.total / maxTotal) * 100);
        parsedAsks.forEach(a => a.percent = (a.total / maxTotal) * 100);

        // Asks need to be reversed for display (highest price at top)
        this.asks.set(parsedAsks.reverse());
        this.bids.set(parsedBids);
        
        if (parsedBids.length > 0 && parsedAsks.length > 0) {
          const bestBid = parsedBids[0].price;
          const bestAsk = parsedAsks[parsedAsks.length - 1].price; // It's reversed
          this.currentPrice.set((bestBid + bestAsk) / 2);
          this.spread.set(bestAsk - bestBid);
        }
      },
      error: (err) => console.error('OrderBook WS Error:', err)
    });
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }
}
