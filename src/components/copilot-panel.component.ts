import { Component, inject, signal, ChangeDetectionStrategy } from '@angular/core';
import { GeminiService } from '../services/gemini.service';

@Component({
  selector: 'app-copilot-panel',
  standalone: true,
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="h-full flex flex-col bg-[#050505]">
      <div class="p-3 border-b border-slate-800/50 font-sans font-semibold text-slate-300 uppercase tracking-wider text-[10px] flex items-center justify-between shadow-sm">
        <div class="flex items-center">
          <svg class="w-4 h-4 mr-2 text-indigo-400" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 10V3L4 14h7v7l9-11h-7z"></path></svg>
          Vision Copilot
        </div>
        @if (gemini.isThinking()) {
          <div class="flex space-x-1">
            <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce"></div>
            <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style="animation-delay: 0.1s"></div>
            <div class="w-1.5 h-1.5 bg-indigo-500 rounded-full animate-bounce" style="animation-delay: 0.2s"></div>
          </div>
        }
      </div>
      
      <div class="flex-1 overflow-y-auto p-4 space-y-4 text-sm font-sans bg-[#020617]">
        @for (msg of messages(); track msg.id) {
          <div [class]="msg.role === 'user' ? 'flex justify-end' : 'flex justify-start'">
            <div class="inline-block max-w-[90%] p-3 rounded-lg shadow-sm" 
                 [class]="msg.role === 'user' ? 'bg-indigo-600/20 text-indigo-100 border border-indigo-500/30' : 'bg-slate-800/40 text-slate-300 border border-slate-700/50'">
              {{msg.content}}
            </div>
          </div>
        }
      </div>

      <div class="p-3 border-t border-slate-800/50 bg-[#050505]">
        <div class="relative">
          <input #chatInput type="text" 
                 class="w-full bg-slate-900/50 border border-slate-700/50 rounded-md py-2 pl-3 pr-10 text-sm text-white placeholder-slate-500 focus:outline-none focus:border-indigo-500/50 focus:ring-1 focus:ring-indigo-500/50 transition-all"
                 placeholder="Ask Copilot to analyze..."
                 (keydown.enter)="sendMessage(chatInput.value); chatInput.value = ''">
          <button class="absolute right-2 top-1.5 p-1 text-slate-500 hover:text-indigo-400 transition-colors" (click)="sendMessage(chatInput.value); chatInput.value = ''">
            <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"></path></svg>
          </button>
        </div>
        <div class="flex space-x-2 mt-2">
          <button class="text-[10px] px-2 py-1.5 bg-slate-800/40 hover:bg-slate-700/60 text-slate-400 rounded border border-slate-700/50 transition-colors" (click)="sendMessage('Synthesize current order book depth vs recent macro events.')">Synthesize Depth</button>
          <button class="text-[10px] px-2 py-1.5 bg-slate-800/40 hover:bg-slate-700/60 text-slate-400 rounded border border-slate-700/50 transition-colors" (click)="sendMessage('Identify Wyckoff distribution phases on 1D chart.')">Wyckoff Scan</button>
        </div>
      </div>
    </div>
  `
})
export class CopilotPanelComponent {
  gemini = inject(GeminiService);
  messages = signal<{id: number, role: 'user'|'ai', content: string}[]>([
    { id: 1, role: 'ai', content: 'CANN.ON.AI initialized. Triple Confirm Alert Ladder active. Monitoring order flow, technical structures, and macro sentiment. How can I assist your execution today?' }
  ]);

  async sendMessage(content: string) {
    if (!content.trim()) return;
    
    this.messages.update(m => [...m, { id: Date.now(), role: 'user', content }]);
    
    // Simulate context gathering
    const context = `User asked: ${content}. Current BTC price is 64230. Order book shows heavy resistance at 65000. Macro news indicates SEC delay on ETH ETF.`;
    
    const response = await this.gemini.analyzeMarketContext(context);
    
    this.messages.update(m => [...m, { id: Date.now(), role: 'ai', content: response }]);
  }
}
