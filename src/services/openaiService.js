// src/services/openaiService.js
import OpenAI from "openai";

let openai = null;

function getOpenAIClient() {
  if (!openai) {
    if (!process.env.OPENAI_API_KEY) {
      throw new Error("OPENAI_API_KEY no definido");
    }
    openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });
  }
  return openai;
}

/**
 * Analiza mensaje y devuelve intención + respuesta breve
 * @param {string} message
 * @returns {Promise<{intent:string, answer:string}>}
 */
export async function analyzeMessageWithOpenAI(message) {
  const client = getOpenAIClient();

  const systemPrompt = `Eres un asistente para una ferretería. Identifica la intención del usuario en una de estas claves:
- pregunta_producto
- cotizar
- pedir
- horario
- saludo
- otro
Devuelve una respuesta en texto y la intención.`;

  const userPrompt = `Mensaje: """${message}"""
Responde en formato JSON: {"intent": "...", "answer": "..."}.
La respuesta debe ser corta y util para enviar al cliente.`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    max_tokens: 300
  });

  const text = completion.choices?.[0]?.message?.content || "";

  try {
    const parsed = JSON.parse(text);
    return { intent: parsed.intent || "otro", answer: parsed.answer || text };
  } catch (err) {
    // si no vino JSON, intent heurístico simple (fallback)
    return { intent: "otro", answer: text };
  }
}

/**
 * Extrae items de cotización desde texto libre usando OpenAI.
 * Retorna un array de { product: string, quantity: number }
 */
export async function parseItemsFromText(message) {
  const client = getOpenAIClient();

  const prompt = `Extrae de este texto una lista de productos y cantidades que el cliente solicita.
Devuelve únicamente un JSON con un array de objetos: [{"product":"nombre producto","quantity":N}, ...].
Si no detectas cantidades explícitas intenta inferir, pero si no se puede devolver [].

Texto:
"""${message}"""`;

  const completion = await client.chat.completions.create({
    model: "gpt-4o-mini",
    messages: [{ role: "user", content: prompt }],
    max_tokens: 300
  });

  const text = completion.choices?.[0]?.message?.content || "";

  try {
    const parsed = JSON.parse(text);
    if (Array.isArray(parsed)) return parsed.map((p) => ({ product: p.product, quantity: Number(p.quantity) || 1 }));
    // Si el modelo devolvió {items: [...]}
    if (parsed.items && Array.isArray(parsed.items)) return parsed.items.map((p) => ({ product: p.product, quantity: Number(p.quantity) || 1 }));
    return [];
  } catch (err) {
    // fallback: no se pudo parsear
    return [];
  }
}