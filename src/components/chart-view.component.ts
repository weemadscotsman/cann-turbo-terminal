import { Component, ElementRef, ViewChild, AfterViewInit, OnDestroy, ChangeDetectionStrategy, signal } from '@angular/core';
import { MarketService, Candle } from '../services/market.service';
import { Subscription } from 'rxjs';
import { CommonModule } from '@angular/common';

declare const LightweightCharts: any;

@Component({
  selector: 'app-chart-view',
  standalone: true,
  imports: [CommonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="absolute inset-0 flex flex-col">
      <div class="h-12 border-b border-slate-800/50 flex items-center px-4 justify-between bg-[#050505] z-10">
        <div class="flex items-center space-x-4">
          <span class="font-bold text-lg tracking-tight text-white">BTC/USDT</span>
          <span class="text-emerald-400 font-mono text-sm">{{ currentPrice() | number:'1.2-2' }}</span>
          <span class="text-xs text-slate-500 bg-slate-800/50 px-2 py-1 rounded border border-slate-700/50">1D</span>
        </div>
        <div class="flex space-x-2">
          <button (click)="toggleIndicators()" 
                  [class.bg-indigo-600]="showIndicators()" [class.text-white]="showIndicators()"
                  [class.bg-slate-800]="!showIndicators()" [class.text-slate-300]="!showIndicators()"
                  class="px-3 py-1.5 text-xs font-medium hover:bg-indigo-500 hover:text-white rounded border border-slate-700/50 transition-colors">
            {{ showIndicators() ? 'Hide Indicators' : 'Indicators (SMA 20)' }}
          </button>
          <button (click)="runAutoScan()" [disabled]="isScanning()"
                  class="px-3 py-1.5 text-xs font-medium bg-indigo-600/20 hover:bg-indigo-600/40 text-indigo-400 border border-indigo-500/30 rounded transition-colors flex items-center disabled:opacity-50 disabled:cursor-not-allowed">
            @if (isScanning()) {
              <svg class="animate-spin w-3 h-3 mr-1.5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24"><circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle><path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path></svg>
              Scanning...
            } @else {
              <svg class="w-3 h-3 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
              Auto-Scan
            }
          </button>
        </div>
      </div>
      <div #chartContainer class="flex-1 w-full bg-[#020617]"></div>
    </div>
  `
})
export class ChartViewComponent implements AfterViewInit, OnDestroy {
  @ViewChild('chartContainer') container!: ElementRef<HTMLDivElement>;
  private chart: any;
  private series: any;
  private smaSeries: any;
  private resizeObserver: ResizeObserver | null = null;
  private sub: Subscription | null = null;
  private historicalData: Candle[] = [];
  
  currentPrice = signal<number>(0);
  showIndicators = signal<boolean>(false);
  isScanning = signal<boolean>(false);

  constructor(private market: MarketService) {}

  async ngAfterViewInit() {
    this.chart = LightweightCharts.createChart(this.container.nativeElement, {
      layout: { background: { color: '#020617' }, textColor: '#64748b' },
      grid: { vertLines: { color: '#0f172a' }, horzLines: { color: '#0f172a' } },
      crosshair: { mode: 0, vertLine: { color: '#334155', labelBackgroundColor: '#1e293b' }, horzLine: { color: '#334155', labelBackgroundColor: '#1e293b' } },
      rightPriceScale: { borderColor: '#0f172a' },
      timeScale: { borderColor: '#0f172a' }
    });

    this.series = this.chart.addSeries(LightweightCharts.CandlestickSeries, {
      upColor: '#10b981', downColor: '#f43f5e',
      borderVisible: false, wickUpColor: '#10b981', wickDownColor: '#f43f5e'
    });

    try {
      this.historicalData = await this.market.getHistoricalKlines('BTCUSDT', '1d');
      this.series.setData(this.historicalData);
      if (this.historicalData.length > 0) {
        this.currentPrice.set(this.historicalData[this.historicalData.length - 1].close);
      }
      
      this.sub = this.market.getKlineStream('BTCUSDT', '1d').subscribe({
        next: (tick) => {
          this.series.update(tick);
          this.currentPrice.set(tick.close);
          
          // Update historical data array for indicators
          const lastIdx = this.historicalData.length - 1;
          if (this.historicalData[lastIdx] && this.historicalData[lastIdx].time === tick.time) {
            this.historicalData[lastIdx] = tick;
          } else {
            this.historicalData.push(tick);
          }

          // Update SMA if visible
          if (this.showIndicators() && this.smaSeries) {
            const smaData = this.calculateSMA(this.historicalData, 20);
            if (smaData.length > 0) {
              this.smaSeries.update(smaData[smaData.length - 1]);
            }
          }
        },
        error: (err) => console.error('WS Error:', err)
      });
    } catch (e) {
      console.error('Failed to load chart data', e);
    }
    
    this.resizeObserver = new ResizeObserver(() => {
      this.chart.applyOptions({ 
        width: this.container.nativeElement.clientWidth, 
        height: this.container.nativeElement.clientHeight 
      });
    });
    this.resizeObserver.observe(this.container.nativeElement);
  }

  toggleIndicators() {
    this.showIndicators.set(!this.showIndicators());
    if (this.showIndicators()) {
      if (!this.smaSeries) {
        this.smaSeries = this.chart.addSeries(LightweightCharts.LineSeries, { 
          color: '#3b82f6', 
          lineWidth: 2,
          crosshairMarkerVisible: false,
          priceLineVisible: false
        });
      }
      const smaData = this.calculateSMA(this.historicalData, 20);
      this.smaSeries.setData(smaData);
    } else {
      if (this.smaSeries) {
        this.chart.removeSeries(this.smaSeries);
        this.smaSeries = null;
      }
    }
  }

  async runAutoScan() {
    if (this.historicalData.length < 10) return;
    
    this.isScanning.set(true);
    // Simulate AI scanning delay
    await new Promise(resolve => setTimeout(resolve, 1500));
    this.isScanning.set(false);

    // Add technical markers based on recent data
    const markers: any[] = [];
    const len = this.historicalData.length;
    
    // Find a recent local low
    let lowestIdx = len - 10;
    for (let i = len - 10; i < len; i++) {
      if (this.historicalData[i].low < this.historicalData[lowestIdx].low) lowestIdx = i;
    }
    
    markers.push({
      time: this.historicalData[lowestIdx].time,
      position: 'belowBar',
      color: '#10b981',
      shape: 'arrowUp',
      text: 'AI: Liquidity Grab / Support'
    });

    // Find a recent local high
    let highestIdx = len - 10;
    for (let i = len - 10; i < len; i++) {
      if (this.historicalData[i].high > this.historicalData[highestIdx].high) highestIdx = i;
    }

    if (highestIdx !== lowestIdx) {
      markers.push({
        time: this.historicalData[highestIdx].time,
        position: 'aboveBar',
        color: '#f43f5e',
        shape: 'arrowDown',
        text: 'AI: Supply Zone'
      });
    }

    // Sort markers by time as required by lightweight-charts
    markers.sort((a, b) => a.time - b.time);
    this.series.setMarkers(markers);
  }

  private calculateSMA(data: Candle[], period: number) {
    const sma = [];
    for (let i = period - 1; i < data.length; i++) {
      let sum = 0;
      for (let j = 0; j < period; j++) {
        sum += data[i - j].close;
      }
      sma.push({ time: data[i].time, value: sum / period });
    }
    return sma;
  }

  ngOnDestroy() {
    if (this.sub) this.sub.unsubscribe();
    if (this.resizeObserver) this.resizeObserver.disconnect();
    if (this.chart) this.chart.remove();
  }
}
