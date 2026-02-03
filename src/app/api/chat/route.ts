import { NextResponse } from 'next/server';

export async function POST(req: Request) {
    try {
        const { messages, model } = await req.json();

        let apiKey = process.env.OPENROUTER_API_KEY;

        // Switch key based on model if needed, 
        // but usually a single OpenRouter key works for all models on OpenRouter.
        // The user provided 3 separate keys, which might be for different providers 
        // but they look like OpenRouter keys (sk-or-...).

        if (model.includes('arcee')) {
            apiKey = process.env.OPENROUTER_API_KEY_ARCEE;
        } else if (model.includes('qwen')) {
            apiKey = process.env.OPENROUTER_API_KEY_QWEN;
        } else {
            apiKey = process.env.OPENROUTER_API_KEY_OPENAI;
        }

        const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
            method: "POST",
            headers: {
                "Authorization": `Bearer ${apiKey}`,
                "Content-Type": "application/json",
                "HTTP-Referer": "http://localhost:3001",
                "X-Title": "Deepchat IDE",
            },
            body: JSON.stringify({
                "model": model,
                "messages": messages,
            })
        });

        const data = await response.json();

        if (!response.ok) {
            return NextResponse.json(data, { status: response.status });
        }

        return NextResponse.json(data);


    } catch (error: any) {
        console.error('Chat API Error:', error);
        return NextResponse.json({ error: 'Failed to fetch AI response' }, { status: 500 });
    }
}
