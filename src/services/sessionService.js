// src/services/sessionService.js
import { createClient } from "redis";

let client;

/**
 * Inicializa la conexión Redis.
 * Usa REDIS_URL o por defecto redis://127.0.0.1:6379
 */
export async function initRedis() {
  if (client) return client;
  const url = process.env.REDIS_URL || "redis://127.0.0.1:6379";
  client = createClient({ url });
  client.on("error", (err) => console.error("Redis Client Error", err));
  await client.connect();
  console.log("✅ Redis conectado:", url);
  return client;
}

/**
 * Guarda sesión (obj JSON) para sender_psid con TTL opcional (segundos)
 */
export async function setSession(sender_psid, sessionObj, ttlSeconds = 60 * 60 * 24) {
  if (!client) await initRedis();
  const key = `session:${sender_psid}`;
  await client.set(key, JSON.stringify(sessionObj), { EX: ttlSeconds });
}

/**
 * Recupera sesión para sender_psid. Retorna objeto o null.
 */
export async function getSession(sender_psid) {
  if (!client) await initRedis();
  const key = `session:${sender_psid}`;
  const raw = await client.get(key);
  if (!raw) return null;
  try {
    return JSON.parse(raw);
  } catch (e) {
    return null;
  }
}

/**
 * Borra sesión del sender_psid
 */
export async function clearSession(sender_psid) {
  if (!client) await initRedis();
  const key = `session:${sender_psid}`;
  await client.del(key);
}