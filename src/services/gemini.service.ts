import { Injectable, signal } from '@angular/core';
import { GoogleGenAI } from '@google/genai';

declare const GEMINI_API_KEY: string;

@Injectable({ providedIn: 'root' })
export class GeminiService {
  private ai = new GoogleGenAI({ apiKey: GEMINI_API_KEY });
  public isThinking = signal(false);

  async analyzeMarketContext(context: string): Promise<string> {
    this.isThinking.set(true);
    try {
      const response = await this.ai.models.generateContent({
        model: 'gemini-3.1-pro-preview',
        contents: `You are an elite quantitative analyst AI embedded in a trading terminal. Analyze this market context and provide a highly dense, actionable synthesis. Keep it concise, professional, and focus on probabilistic outcomes. Context: ${context}`,
      });
      return response.text || 'No analysis generated.';
    } catch (e) {
      console.error(e);
      return 'Error connecting to AI Copilot. Please check your connection or API key.';
    } finally {
      this.isThinking.set(false);
    }
  }
}
