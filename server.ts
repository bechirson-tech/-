import dotenv from 'dotenv';
dotenv.config();

import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { GoogleGenAI } from '@google/genai';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const app = express();
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

app.use(express.json({ limit: '4mb' }));

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
  httpOptions: { headers: { 'User-Agent': 'aistudio-build' } },
});

const organizeSchema = z.object({
  idea: z.string().min(4).max(1200),
  category: z.enum(['comedy', 'sports', 'drama', 'useful']).optional(),
});

app.get('/api/health', (_req, res) => {
  res.json({ status: 'ok' });
});

app.post('/api/ai/organize-story', async (req, res) => {
  try {
    const parsed = organizeSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({ error: 'يرجى كتابة فكرة الموقف بشكل أوضح (4 أحرف على الأقل).' });
      return;
    }

    if (!process.env.GEMINI_API_KEY) {
      res.status(503).json({
        error: 'مفتاح الذكاء الاصطناعي غير مضبوط حالياً. يرجى ضبطه في إعدادات Secrets.',
      });
      return;
    }

    const { idea, category } = parsed.data;
    const interaction = await ai.interactions.create({
      model: 'gemini-helium',
      system_instruction:
        'أنت محرر كوميدي جزائري محترف في منصة "ضحكني DZ". اكتب باللغة العربية الفصحى السلسة الخفيفة بروح جزائرية محببة ومضحكة ومناسبة لجميع الأعمار. أعد النتيجة بصيغة JSON فقط حسب المخطط المطلوب، واجعل imagePrompt باللغة الإنجليزية لوصف صورة تعبيرية واقعية أو كوميدية دافئة بدون أي نصوص مكتوبة داخل الصورة.',
      input: `الفكرة الأولية: "${idea}"${category ? `\nالتصنيف المقترح من المستخدم: ${category}` : ''}`,
      store: false,
      response_format: {
        type: 'text',
        mime_type: 'application/json',
        schema: {
          type: 'object',
          properties: {
            title: { type: 'string', description: 'عنوان قصير وجذاب ومضحك للموقف (حتى 70 حرفاً)' },
            body: { type: 'string', description: 'صياغة الموقف بشكل مشوق ومرتب مع قفلة كوميدية ذكية' },
            category: { type: 'string', enum: ['comedy', 'sports', 'drama', 'useful'] },
            punchline: { type: 'string', description: 'جملة الختام المضحكة' },
            imagePrompt: { type: 'string', description: 'وصف تفصيلي باللغة الإنجليزية لتوليد صورة معبرة بدون نصوص' },
          },
          required: ['title', 'body', 'category', 'punchline', 'imagePrompt'],
        },
      },
    });

    const raw = interaction.output_text?.trim();
    if (!raw) {
      res.status(502).json({ error: 'لم يتم إرجاع نتيجة صالحة من المساعد الذكي.' });
      return;
    }

    const result = JSON.parse(raw);
    res.json(result);
  } catch (err: unknown) {
    console.error('Organize story error:', err);
    const message = err instanceof Error ? err.message : 'تعذر تنظيم القصة حالياً.';
    if (message.includes('PERMISSION_DENIED') || message.includes('API_KEY_INVALID')) {
      res.status(401).json({
        error: 'يرجى التحقق من مفتاح API في لوحة Settings > Secrets.',
      });
      return;
    }
    res.status(500).json({ error: 'حدث خطأ أثناء التواصل مع المساعد الذكي. حاول مجدداً.' });
  }
});

app.post('/api/ai/generate-image', (_req, res) => {
  res.status(403).json({
    error: 'توليد الصور بالذكاء الاصطناعي غير مفعّل لأن مفتاح API المدفوع غير محدد. يمكنك رفع صورة من جهازك أو اختيار صورة تعبيرية جاهزة من المعرض أدناه.',
  });
});

async function startServer() {
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Not Found');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Dahakni DZ server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
