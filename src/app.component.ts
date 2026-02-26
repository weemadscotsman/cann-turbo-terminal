import { Component, ChangeDetectionStrategy, OnInit, OnDestroy, signal } from '@angular/core';
import { ChartViewComponent } from './components/chart-view.component';
import { CopilotPanelComponent } from './components/copilot-panel.component';
import { OrderBookComponent } from './components/order-book.component';
import { NewsFeedComponent } from './components/news-feed.component';
import { PositionsComponent } from './components/positions.component';
import { OrderEntryComponent } from './components/order-entry.component';
import { MarketService } from './services/market.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, ChartViewComponent, CopilotPanelComponent, OrderBookComponent, NewsFeedComponent, PositionsComponent, OrderEntryComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-screen w-screen bg-[#020617] text-slate-300 font-sans overflow-hidden flex flex-col">
      <!-- Top Bar -->
      <header class="h-8 border-b border-slate-800/80 flex items-center px-4 bg-[#050505] text-[11px] font-mono shrink-0 shadow-sm z-20">
         <div class="flex items-center mr-6">
            <div class="w-2 h-2 rounded-full bg-emerald-500 animate-pulse mr-2"></div>
            <span class="font-bold text-slate-300 tracking-widest uppercase">CANN.ON.AI TURBO</span>
         </div>
         <div class="flex space-x-8 animate-marquee whitespace-nowrap overflow-hidden flex-1">
            @for (ticker of tickers(); track ticker.s) {
              <span [class]="ticker.c > ticker.o ? 'text-emerald-400' : 'text-rose-500'">
                {{ ticker.s }} {{ ticker.c | number:'1.2-2' }} ({{ ((ticker.c - ticker.o) / ticker.o * 100) | number:'1.2-2' }}%)
              </span>
            }
         </div>
         <div class="ml-4 flex items-center space-x-3 text-slate-500">
            <span>PING: {{ ping() }}ms</span>
            <span class="text-emerald-400">API: CONNECTED</span>
         </div>
      </header>

      <!-- Main Workspace -->
      <main class="flex-1 grid grid-cols-12 gap-px bg-slate-800/50 overflow-hidden">
        
        <!-- Left Col: Order Book & Order Entry -->
        <div class="col-span-3 bg-[#050505] flex flex-col overflow-hidden shadow-xl z-10">
          <app-order-book class="flex-1"></app-order-book>
          <app-order-entry class="h-[420px] shrink-0"></app-order-entry>
        </div>

        <!-- Center Col: Chart & Positions -->
        <div class="col-span-6 bg-[#050505] flex flex-col overflow-hidden relative z-0">
          <div class="flex-1 relative border-b border-slate-800/50">
            <app-chart-view></app-chart-view>
          </div>
          <div class="h-72 shrink-0">
            <app-positions></app-positions>
          </div>
        </div>

        <!-- Right Col: AI Copilot & News -->
        <div class="col-span-3 bg-[#050505] flex flex-col overflow-hidden shadow-xl z-10">
          <app-copilot-panel class="flex-1 border-b border-slate-800/50"></app-copilot-panel>
          <app-news-feed class="h-1/3 shrink-0"></app-news-feed>
        </div>

      </main>
    </div>
  `
})
export class AppComponent implements OnInit, OnDestroy {
  tickers = signal<any[]>([]);
  ping = signal<number>(12);
  private sub: Subscription | null = null;
  private pingInterval: any;

  constructor(private market: MarketService) {}

  ngOnInit() {
    const targetSymbols = ['BTCUSDT', 'ETHUSDT', 'SOLUSDT', 'BNBUSDT', 'XRPUSDT', 'DOGEUSDT', 'ADAUSDT', 'AVAXUSDT', 'LINKUSDT'];
    
    this.sub = this.market.getTickerStream().subscribe({
      next: (data) => {
        const filtered = data.filter(d => targetSymbols.includes(d.s));
        if (filtered.length > 0) {
          // Merge updates
          const current = this.tickers();
          const updated = [...current];
          filtered.forEach(f => {
            const idx = updated.findIndex(u => u.s === f.s);
            if (idx >= 0) updated[idx] = f;
            else updated.push(f);
          });
          this.tickers.set(updated);
        }
      },
      error: (err) => console.error('Ticker WS Error:', err)
    });

    this.pingInterval = setInterval(() => {
      this.ping.set(Math.floor(Math.random() * 15) + 5); // Simulate ping jitter
    }, 2000);
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
    if (this.pingInterval) clearInterval(this.pingInterval);
  }
}
