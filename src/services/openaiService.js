// Servicio minimal para invocar OpenAI (instalar dependencia "openai")
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Obtiene la intención básica y una respuesta usando un modelo de completions/chat
 * @param {string} message
 * @returns {Promise<{intent:string, answer:string}>}
 */
export async function analyzeMessageWithOpenAI(message) {
  if (!process.env.OPENAI_API_KEY) {
    throw new Error("OPENAI_API_KEY no definido");
  }

  // Ejemplo simple con chat completions
  const systemPrompt = `Eres un asistente para una ferretería. Identifica intención (pregunta_producto, cotizar, pedir, horario, otro) y responde de forma concisa.`;
  const userPrompt = `Mensaje: "${message}"\nResponde con JSON: {"intent": "...", "answer": "..."}`;

  const completion = await openai.chat.completions.create({
    model: "gpt-4o-mini", // o gpt-4o, gpt-4o-mini, ajusta según tu cuenta
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userPrompt }
    ],
    max_tokens: 300
  });

  // Extrae texto y trata de parsear JSON
  const text = completion.choices?.[0]?.message?.content || "";
  try {
    const parsed = JSON.parse(text);
    return { intent: parsed.intent || "otro", answer: parsed.answer || text };
  } catch (err) {
    // si no viene JSON, devolvemos raw
    return { intent: "otro", answer: text };
  }
}