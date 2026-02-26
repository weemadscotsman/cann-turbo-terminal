import { Component, ChangeDetectionStrategy, signal, computed } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ExecutionService } from '../services/execution.service';
import { MarketService } from '../services/market.service';

@Component({
  selector: 'app-order-entry',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-[#050505] border-t border-slate-800/50">
      <div class="p-3 border-b border-slate-800/50 font-sans font-semibold text-slate-300 uppercase tracking-wider text-[10px] shadow-sm flex justify-between items-center bg-[#020617]">
        <span>Order Entry</span>
        <span class="text-indigo-400">BTC/USDT</span>
      </div>
      
      <div class="p-4 flex-1 overflow-y-auto">
        <!-- Order Type Tabs -->
        <div class="flex bg-slate-900 rounded-md p-1 mb-4 border border-slate-800">
          <button (click)="orderType.set('LIMIT')" [class.bg-slate-700]="orderType() === 'LIMIT'" [class.text-white]="orderType() === 'LIMIT'" class="flex-1 py-1.5 text-xs font-medium text-slate-400 rounded transition-colors">Limit</button>
          <button (click)="orderType.set('MARKET')" [class.bg-slate-700]="orderType() === 'MARKET'" [class.text-white]="orderType() === 'MARKET'" class="flex-1 py-1.5 text-xs font-medium text-slate-400 rounded transition-colors">Market</button>
          <button (click)="orderType.set('STOP')" [class.bg-slate-700]="orderType() === 'STOP'" [class.text-white]="orderType() === 'STOP'" class="flex-1 py-1.5 text-xs font-medium text-slate-400 rounded transition-colors">Stop</button>
        </div>

        <!-- Side Toggle -->
        <div class="flex space-x-2 mb-4">
          <button (click)="side.set('BUY')" [class.bg-emerald-500]="side() === 'BUY'" [class.text-white]="side() === 'BUY'" [class.bg-slate-800]="side() !== 'BUY'" [class.text-slate-400]="side() !== 'BUY'" class="flex-1 py-2 text-sm font-bold rounded border border-emerald-500/30 transition-colors">BUY / LONG</button>
          <button (click)="side.set('SELL')" [class.bg-rose-500]="side() === 'SELL'" [class.text-white]="side() === 'SELL'" [class.bg-slate-800]="side() !== 'SELL'" [class.text-slate-400]="side() !== 'SELL'" class="flex-1 py-2 text-sm font-bold rounded border border-rose-500/30 transition-colors">SELL / SHORT</button>
        </div>

        <!-- Inputs -->
        <div class="space-y-3">
          @if (orderType() !== 'MARKET') {
            <div>
              <div class="flex justify-between text-[10px] text-slate-500 mb-1 uppercase tracking-wider"><span>Price (USDT)</span></div>
              <div class="relative">
                <input type="number" [value]="price()" (input)="updatePrice($event)" class="w-full bg-slate-900 border border-slate-700 rounded py-2 px-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors font-mono">
              </div>
            </div>
          }

          <div>
            <div class="flex justify-between text-[10px] text-slate-500 mb-1 uppercase tracking-wider"><span>Size (BTC)</span></div>
            <div class="relative">
              <input type="number" [value]="qty()" (input)="updateQty($event)" class="w-full bg-slate-900 border border-slate-700 rounded py-2 px-3 text-sm text-white focus:outline-none focus:border-indigo-500 transition-colors font-mono">
            </div>
          </div>

          <!-- Slider -->
          <div class="pt-2 pb-4">
            <input type="range" min="0" max="100" value="0" class="w-full h-1 bg-slate-800 rounded-lg appearance-none cursor-pointer accent-indigo-500">
            <div class="flex justify-between text-[9px] text-slate-500 mt-1 font-mono">
              <span>0%</span><span>25%</span><span>50%</span><span>75%</span><span>100%</span>
            </div>
          </div>
          
          <!-- TP / SL -->
          <div class="flex space-x-2">
            <div class="flex-1">
              <div class="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Take Profit</div>
              <input type="number" placeholder="Optional" class="w-full bg-slate-900 border border-slate-700 rounded py-1.5 px-2 text-xs text-white focus:outline-none focus:border-emerald-500 transition-colors font-mono">
            </div>
            <div class="flex-1">
              <div class="text-[10px] text-slate-500 mb-1 uppercase tracking-wider">Stop Loss</div>
              <input type="number" placeholder="Optional" class="w-full bg-slate-900 border border-slate-700 rounded py-1.5 px-2 text-xs text-white focus:outline-none focus:border-rose-500 transition-colors font-mono">
            </div>
          </div>
        </div>
      </div>

      <!-- Action Footer -->
      <div class="p-4 bg-[#020617] border-t border-slate-800/50">
        <div class="flex justify-between text-xs mb-3 font-mono">
          <span class="text-slate-500">Order Value</span>
          <span class="text-white">{{ orderValue() | currency:'USD':'symbol':'1.2-2' }}</span>
        </div>
        <div class="flex justify-between text-xs mb-4 font-mono">
          <span class="text-slate-500">Available Margin</span>
          <span class="text-white">{{ exec.cash() | currency:'USD':'symbol':'1.2-2' }}</span>
        </div>
        
        <button (click)="submitOrder()" 
                [class.bg-emerald-600]="side() === 'BUY'" [class.hover:bg-emerald-500]="side() === 'BUY'"
                [class.bg-rose-600]="side() === 'SELL'" [class.hover:bg-rose-500]="side() === 'SELL'"
                class="w-full py-3 rounded text-white font-bold text-sm tracking-wide transition-colors shadow-lg flex justify-center items-center">
          @if (isSubmitting()) {
            <svg class="animate-spin w-4 h-4 mr-2" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
            ROUTING TO BROKER...
          } @else {
            {{ side() === 'BUY' ? 'PLACE BUY ORDER' : 'PLACE SELL ORDER' }}
          }
        </button>
      </div>
    </div>
  `
})
export class OrderEntryComponent {
  orderType = signal<'LIMIT'|'MARKET'|'STOP'>('LIMIT');
  side = signal<'BUY'|'SELL'>('BUY');
  price = signal<number>(64230.50);
  qty = signal<number>(0.1);
  isSubmitting = signal<boolean>(false);

  orderValue = computed(() => this.price() * this.qty());

  constructor(public exec: ExecutionService, private market: MarketService) {
    // Auto-update price field with latest ticker if we haven't touched it
    this.market.getTickerStream().subscribe(data => {
      const btc = data.find(d => d.s === 'BTCUSDT');
      if (btc && this.orderType() === 'MARKET') {
        this.price.set(parseFloat(btc.c));
      }
    });
  }

  updatePrice(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    this.price.set(parseFloat(val) || 0);
  }

  updateQty(event: Event) {
    const val = (event.target as HTMLInputElement).value;
    this.qty.set(parseFloat(val) || 0);
  }

  async submitOrder() {
    if (this.qty() <= 0) return;
    
    this.isSubmitting.set(true);
    
    try {
      // This calls the real execution service which formats the payload for Binance/Moonshot
      await this.exec.sendRealOrderToBroker({
        symbol: 'BTCUSDT',
        side: this.side(),
        type: this.orderType() === 'LIMIT' ? 'LIMIT' : 'MARKET',
        qty: this.qty(),
        price: this.orderType() === 'MARKET' ? undefined : this.price()
      });
      
      // Reset form slightly on success
      this.qty.set(0);
    } catch (e) {
      console.error('Order execution failed:', e);
    } finally {
      this.isSubmitting.set(false);
    }
  }
}
