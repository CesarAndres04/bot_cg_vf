// Ejemplo esquemático de adaptador para Pinecone (instalar @pinecone-database/pinecone)
import { PineconeClient } from "@pinecone-database/pinecone";

let pinecone;

export async function initPinecone() {
  if (!process.env.PINECONE_API_KEY || !process.env.PINECONE_ENVIRONMENT) {
    console.warn("Pinecone no configurado (PINECONE_API_KEY/PINECONE_ENVIRONMENT faltan).");
    return null;
  }
  pinecone = new PineconeClient();
  await pinecone.init({
    apiKey: process.env.PINECONE_API_KEY,
    environment: process.env.PINECONE_ENVIRONMENT
  });
  return pinecone;
}

/**
 * Insertar embedding en índice
 * @param {string} indexName
 * @param {Array<number>} vector
 * @param {object} metadata
 */
export async function upsertEmbedding(indexName, vector, metadata = {}) {
  if (!pinecone) await initPinecone();
  if (!pinecone) throw new Error("Pinecone no inicializado");

  const index = pinecone.Index(indexName);
  const id = metadata.id || `item-${Date.now()}`;
  await index.upsert({ upsertRequest: { vectors: [{ id, values: vector, metadata }] } });
  return id;
}

/**
 * Buscar similares
 */
export async function queryEmbedding(indexName, vector, topK = 5) {
  if (!pinecone) await initPinecone();
  if (!pinecone) throw new Error("Pinecone no inicializado");

  const index = pinecone.Index(indexName);
  const queryResponse = await index.query({ queryRequest: { topK, vector, includeMetadata: true } });
  return queryResponse.matches || [];
}