import { Component, ChangeDetectionStrategy, OnInit, OnDestroy, signal, computed } from '@angular/core';
import { MarketService } from '../services/market.service';
import { ExecutionService } from '../services/execution.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-positions',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-[#050505]">
      <!-- Portfolio Summary Header -->
      <div class="grid grid-cols-3 gap-px bg-slate-800/50 border-b border-slate-800/50 shrink-0">
        <div class="bg-[#050505] p-4">
          <div class="text-[10px] text-slate-500 font-sans uppercase tracking-widest mb-1">Portfolio Value</div>
          <div class="text-2xl font-bold text-white font-mono">{{ totalValue() | currency:'USD':'symbol':'1.2-2' }}</div>
          <div class="text-xs mt-1 font-mono" [class]="totalPnl() >= 0 ? 'text-emerald-400' : 'text-rose-500'">
            {{ totalPnl() >= 0 ? '+' : '' }}{{ totalPnl() | currency:'USD':'symbol':'1.2-2' }} 
            ({{ (totalPnl() / initialCapital) * 100 | number:'1.2-2' }}%)
          </div>
        </div>
        <div class="bg-[#050505] p-4">
          <div class="text-[10px] text-slate-500 font-sans uppercase tracking-widest mb-1">Cash Available</div>
          <div class="text-xl font-bold text-white font-mono">{{ exec.cash() | currency:'USD':'symbol':'1.2-2' }}</div>
          <div class="w-full bg-slate-800 h-1 mt-3 rounded-full overflow-hidden">
             <div class="bg-indigo-500 h-full" [style.width.%]="(exec.cash() / totalValue()) * 100"></div>
          </div>
        </div>
        <div class="bg-[#050505] p-4">
          <div class="text-[10px] text-slate-500 font-sans uppercase tracking-widest mb-1">Risk Snapshot</div>
          <div class="flex justify-between text-xs text-slate-400 mb-1">
            <span>Exposure</span>
            <span class="text-white">{{ ((totalValue() - exec.cash()) / totalValue()) * 100 | number:'1.1-1' }}%</span>
          </div>
          <div class="flex justify-between text-xs text-slate-400">
            <span>Open Positions</span>
            <span class="text-white">{{ exec.positions().length }}</span>
          </div>
        </div>
      </div>

      <!-- Tab Navigation -->
      <div class="flex border-b border-slate-800/50 bg-[#020617] shrink-0">
        <button (click)="activeTab.set('positions')" 
                [class.border-indigo-500]="activeTab() === 'positions'" [class.text-white]="activeTab() === 'positions'" [class.bg-[#050505]]="activeTab() === 'positions'"
                class="px-5 py-2.5 text-xs font-medium text-slate-500 border-b-2 border-transparent hover:text-slate-300 transition-colors">
          Positions ({{exec.positions().length}})
        </button>
        <button (click)="activeTab.set('orders')" 
                [class.border-indigo-500]="activeTab() === 'orders'" [class.text-white]="activeTab() === 'orders'" [class.bg-[#050505]]="activeTab() === 'orders'"
                class="px-5 py-2.5 text-xs font-medium text-slate-500 border-b-2 border-transparent hover:text-slate-300 transition-colors">
          Orders ({{exec.orders().length}})
        </button>
        <button (click)="activeTab.set('history')" 
                [class.border-indigo-500]="activeTab() === 'history'" [class.text-white]="activeTab() === 'history'" [class.bg-[#050505]]="activeTab() === 'history'"
                class="px-5 py-2.5 text-xs font-medium text-slate-500 border-b-2 border-transparent hover:text-slate-300 transition-colors">
          History ({{exec.history().length}})
        </button>
      </div>

      <!-- Tab Content -->
      <div class="flex-1 overflow-auto bg-[#020617]">
        
        @if (activeTab() === 'positions') {
          <table class="w-full text-left text-xs">
            <thead class="text-slate-500 font-sans uppercase tracking-wider text-[10px] sticky top-0 bg-[#050505] border-b border-slate-800/50 shadow-sm z-10">
              <tr>
                <th class="px-4 py-3 font-semibold">Symbol</th>
                <th class="px-4 py-3 font-semibold text-right">Qty</th>
                <th class="px-4 py-3 font-semibold text-right">Avg Cost</th>
                <th class="px-4 py-3 font-semibold text-right">Price</th>
                <th class="px-4 py-3 font-semibold text-right">Unreal. P&L</th>
                <th class="px-4 py-3 font-semibold text-right">Weight</th>
              </tr>
            </thead>
            <tbody class="font-mono">
              @for (pos of exec.positions(); track pos.symbol) {
                <tr class="border-b border-slate-800/30 hover:bg-slate-800/40 transition-colors group cursor-pointer">
                  <td class="px-4 py-3 font-bold text-slate-300 group-hover:text-white transition-colors">{{ pos.symbol.replace('USDT', '') }}</td>
                  <td class="px-4 py-3 text-right text-slate-400">{{ pos.qty | number:'1.2-4' }}</td>
                  <td class="px-4 py-3 text-right text-slate-400">{{ pos.avgCost | number:'1.2-2' }}</td>
                  <td class="px-4 py-3 text-right text-slate-300">{{ pos.currentPrice | number:'1.2-2' }}</td>
                  <td class="px-4 py-3 text-right font-bold" [class]="(pos.currentPrice - pos.avgCost) >= 0 ? 'text-emerald-400' : 'text-rose-500'">
                    {{ (pos.currentPrice - pos.avgCost) >= 0 ? '+' : '' }}{{ (pos.currentPrice - pos.avgCost) * pos.qty | currency:'USD':'symbol':'1.2-2' }}
                  </td>
                  <td class="px-4 py-3 text-right text-slate-500">{{ ((pos.currentPrice * pos.qty) / totalValue()) * 100 | number:'1.1-1' }}%</td>
                </tr>
              }
              @if (exec.positions().length === 0) {
                <tr><td colspan="6" class="px-4 py-8 text-center text-slate-500 font-sans">No open positions. Use the Order Entry panel to place a trade.</td></tr>
              }
            </tbody>
          </table>
        }

        @if (activeTab() === 'orders') {
          <table class="w-full text-left text-xs">
            <thead class="text-slate-500 font-sans uppercase tracking-wider text-[10px] sticky top-0 bg-[#050505] border-b border-slate-800/50 shadow-sm z-10">
              <tr>
                <th class="px-4 py-3 font-semibold">Time</th>
                <th class="px-4 py-3 font-semibold">Symbol</th>
                <th class="px-4 py-3 font-semibold">Type</th>
                <th class="px-4 py-3 font-semibold">Side</th>
                <th class="px-4 py-3 font-semibold text-right">Price</th>
                <th class="px-4 py-3 font-semibold text-right">Amount</th>
                <th class="px-4 py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody class="font-mono">
              @for (order of exec.orders(); track order.id) {
                <tr class="border-b border-slate-800/30 hover:bg-slate-800/40 transition-colors cursor-pointer">
                  <td class="px-4 py-3 text-slate-400">{{ order.time | date:'HH:mm:ss' }}</td>
                  <td class="px-4 py-3 font-bold text-slate-300">{{ order.symbol }}</td>
                  <td class="px-4 py-3 text-slate-400">{{ order.type }}</td>
                  <td class="px-4 py-3" [class.text-emerald-400]="order.side === 'BUY'" [class.text-rose-500]="order.side === 'SELL'">{{ order.side }}</td>
                  <td class="px-4 py-3 text-right text-slate-300">{{ order.price | number:'1.2-2' }}</td>
                  <td class="px-4 py-3 text-right text-slate-300">{{ order.qty | number:'1.2-4' }}</td>
                  <td class="px-4 py-3 text-right text-amber-500">{{ order.status }}</td>
                </tr>
              }
              @if (exec.orders().length === 0) {
                <tr><td colspan="7" class="px-4 py-8 text-center text-slate-500 font-sans">No open limit orders.</td></tr>
              }
            </tbody>
          </table>
        }

        @if (activeTab() === 'history') {
          <table class="w-full text-left text-xs">
            <thead class="text-slate-500 font-sans uppercase tracking-wider text-[10px] sticky top-0 bg-[#050505] border-b border-slate-800/50 shadow-sm z-10">
              <tr>
                <th class="px-4 py-3 font-semibold">Time</th>
                <th class="px-4 py-3 font-semibold">Symbol</th>
                <th class="px-4 py-3 font-semibold">Type</th>
                <th class="px-4 py-3 font-semibold">Side</th>
                <th class="px-4 py-3 font-semibold text-right">Exec Price</th>
                <th class="px-4 py-3 font-semibold text-right">Amount</th>
                <th class="px-4 py-3 font-semibold text-right">Status</th>
              </tr>
            </thead>
            <tbody class="font-mono">
              @for (hist of exec.history(); track hist.id) {
                <tr class="border-b border-slate-800/30 hover:bg-slate-800/40 transition-colors cursor-pointer">
                  <td class="px-4 py-3 text-slate-400">{{ hist.time | date:'HH:mm:ss' }}</td>
                  <td class="px-4 py-3 font-bold text-slate-300">{{ hist.symbol }}</td>
                  <td class="px-4 py-3 text-slate-400">{{ hist.type }}</td>
                  <td class="px-4 py-3" [class.text-emerald-400]="hist.side === 'BUY'" [class.text-rose-500]="hist.side === 'SELL'">{{ hist.side }}</td>
                  <td class="px-4 py-3 text-right text-slate-300">{{ hist.price | number:'1.2-2' }}</td>
                  <td class="px-4 py-3 text-right text-slate-300">{{ hist.qty | number:'1.2-4' }}</td>
                  <td class="px-4 py-3 text-right text-emerald-400">{{ hist.status }}</td>
                </tr>
              }
              @if (exec.history().length === 0) {
                <tr><td colspan="7" class="px-4 py-8 text-center text-slate-500 font-sans">No trade history yet.</td></tr>
              }
            </tbody>
          </table>
        }

      </div>
    </div>
  `
})
export class PositionsComponent implements OnInit, OnDestroy {
  activeTab = signal<'positions' | 'orders' | 'history'>('positions');
  
  initialCapital = 403000; // Starting capital

  totalValue = computed(() => {
    const posValue = this.exec.positions().reduce((acc, pos) => acc + (pos.qty * pos.currentPrice), 0);
    return this.exec.cash() + posValue;
  });

  totalPnl = computed(() => {
    return this.totalValue() - this.initialCapital;
  });

  private sub: Subscription | null = null;

  constructor(private market: MarketService, public exec: ExecutionService) {}

  ngOnInit() {
    this.sub = this.market.getTickerStream().subscribe({
      next: (data) => {
        const currentPositions = this.exec.positions();
        let updated = false;
        
        const newPositions = currentPositions.map(pos => {
          const ticker = data.find(d => d.s === pos.symbol);
          if (ticker) {
            updated = true;
            return { ...pos, currentPrice: parseFloat(ticker.c) };
          }
          return pos;
        });

        if (updated) {
          this.exec.positions.set(newPositions);
        }
      }
    });
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
  }
}
