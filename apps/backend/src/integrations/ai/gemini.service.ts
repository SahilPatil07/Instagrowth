import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';

@Injectable()
export class GeminiService {
  private readonly logger = new Logger(GeminiService.name);

  constructor(private readonly config: ConfigService) {}

  /**
   * Generates a context-aware chat response using the Gemini API.
   * Maps message history to the required role format and passes systemInstructions.
   */
  async generateResponse(
    systemPrompt: string,
    history: { role: 'user' | 'model'; text: string }[],
    userMessage: string
  ): Promise<string> {
    const apiKey = this.config.get<string>('GEMINI_API_KEY');
    
    if (!apiKey) {
      this.logger.warn('GEMINI_API_KEY is not configured on the server. Falling back to placeholder.');
      return "Hi! Our automated systems are currently undergoing maintenance, but we will get back to you shortly.";
    }

    try {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-1.5-flash:generateContent?key=${apiKey}`;

      // Convert history to Gemini contents structure
      const contents = history.map((h) => ({
        role: h.role,
        parts: [{ text: h.text }],
      }));

      // Append current message
      contents.push({
        role: 'user',
        parts: [{ text: userMessage }],
      });

      const payload = {
        contents,
        systemInstruction: {
          parts: [{ text: systemPrompt }],
        },
        generationConfig: {
          maxOutputTokens: 200, // Keep DM responses relatively short & engaging
          temperature: 0.7,
        },
      };

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = await response.json() as any;

      if (data.error) {
        this.logger.error('Gemini API Error details:', data.error);
        throw new Error(`Gemini API Error: ${data.error.message}`);
      }

      const generatedText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!generatedText) {
        throw new Error('Gemini response candidate text is empty');
      }

      return generatedText.trim();
    } catch (err) {
      this.logger.error('Gemini generation failed:', err);
      // Clean fallback in case of errors
      return "Hey! Thanks for reaching out. We received your message and will review it soon!";
    }
  }
}
