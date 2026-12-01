import { NextRequest, NextResponse } from 'next/server';

interface AiRequestBody {
  provider: 'openai' | 'gemini';
  apiKey?: string;
  model?: string;
  question: string;
  context: string;
}

export async function POST(req: NextRequest) {
  try {
    const body = (await req.json()) as AiRequestBody;
    const { provider, apiKey, model, question, context } = body;

    if (!question?.trim()) {
      return NextResponse.json({ error: 'Question is required.' }, { status: 400 });
    }

    const systemPrompt = [
      'You are Reposcope, a principal software architect explaining a GitHub codebase.',
      'Be accurate, concise, and cite exact file paths from the provided repository context.',
      'Never invent files or symbols that are not present in the context.',
      '',
      'Repository Context:',
      context.slice(0, 24000),
    ].join('\n');

    if (provider === 'openai') {
      const key = apiKey?.trim() || process.env.OPENAI_API_KEY;
      if (!key) {
        return NextResponse.json({ error: 'Missing OpenAI API key.' }, { status: 400 });
      }
      const res = await fetch('https://api.openai.com/v1/chat/completions', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${key}`,
        },
        body: JSON.stringify({
          model: model?.trim() || 'gpt-4o-mini',
          temperature: 0.2,
          messages: [
            { role: 'system', content: systemPrompt },
            { role: 'user', content: question },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json({ error: `OpenAI error (${res.status}): ${err.slice(0, 200)}` }, { status: res.status });
      }
      const json = (await res.json()) as {
        choices?: Array<{ message?: { content?: string } }>;
      };
      return NextResponse.json({
        answer: json.choices?.[0]?.message?.content ?? 'No response returned.',
      });
    }

    if (provider === 'gemini') {
      const key = apiKey?.trim() || process.env.GEMINI_API_KEY;
      if (!key) {
        return NextResponse.json({ error: 'Missing Gemini API key.' }, { status: 400 });
      }
      const geminiModel = model?.trim() || 'gemini-2.5-flash';
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(
        geminiModel
      )}:generateContent?key=${encodeURIComponent(key)}`;
      const res = await fetch(url, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              role: 'user',
              parts: [{ text: `${systemPrompt}\n\nUser Question: ${question}` }],
            },
          ],
        }),
      });
      if (!res.ok) {
        const err = await res.text();
        return NextResponse.json({ error: `Gemini error (${res.status}): ${err.slice(0, 200)}` }, { status: res.status });
      }
      const json = (await res.json()) as {
        candidates?: Array<{ content?: { parts?: Array<{ text?: string }> } }>;
      };
      return NextResponse.json({
        answer: json.candidates?.[0]?.content?.parts?.[0]?.text ?? 'No response returned.',
      });
    }

    return NextResponse.json({ error: 'Unsupported AI provider.' }, { status: 400 });
  } catch (error) {
    const message = error instanceof Error ? error.message : 'AI request failed.';
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
