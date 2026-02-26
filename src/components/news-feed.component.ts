import { Component, ChangeDetectionStrategy, OnInit, signal } from '@angular/core';

interface NewsItem { id: string; time: string; source: string; headline: string; url: string; }

@Component({
  selector: 'app-news-feed',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-[#050505]">
      <div class="p-3 border-b border-slate-800/50 font-sans font-semibold text-slate-300 uppercase tracking-wider text-[10px] flex justify-between shadow-sm">
        <span>Macro Feed</span>
        <span class="text-emerald-400 flex items-center"><span class="w-1.5 h-1.5 rounded-full bg-emerald-400 mr-1.5 animate-pulse"></span>LIVE</span>
      </div>
      <div class="flex-1 overflow-y-auto p-3 space-y-4 bg-[#020617]">
        @if (newsItems().length === 0) {
          <div class="text-slate-500 text-xs text-center mt-4">Loading news...</div>
        }
        @for (news of newsItems(); track news.id) {
          <a [href]="news.url" target="_blank" rel="noopener noreferrer" class="block group cursor-pointer border-l-2 border-transparent hover:border-indigo-500 pl-2 transition-all">
            <div class="flex items-center space-x-2 mb-1">
              <span class="text-[10px] font-mono text-slate-500">{{news.time}}</span>
              <span class="text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider bg-slate-800/50 text-slate-400 border border-slate-700/50">{{news.source}}</span>
            </div>
            <p class="text-sm text-slate-300 group-hover:text-white transition-colors leading-snug">{{news.headline}}</p>
          </a>
        }
      </div>
    </div>
  `
})
export class NewsFeedComponent implements OnInit {
  newsItems = signal<NewsItem[]>([]);

  async ngOnInit() {
    try {
      const res = await fetch('https://min-api.cryptocompare.com/data/v2/news/?lang=EN');
      const data = await res.json();
      if (data && data.Data) {
        this.newsItems.set(data.Data.slice(0, 15).map((n: any) => ({
          id: n.id,
          time: new Date(n.published_on * 1000).toLocaleTimeString([], {hour: '2-digit', minute:'2-digit'}),
          source: n.source_info.name,
          headline: n.title,
          url: n.url
        })));
      }
    } catch (e) {
      console.error('Failed to load news', e);
    }
  }
}
