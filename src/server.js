import dotenv from "dotenv";

// IMPORTANTE: Cargar dotenv ANTES de importar cualquier módulo que use process.env
dotenv.config();

// Debug: verificar que las variables se cargaron
console.log("🔍 DB_PASS:", process.env.DB_PASS ? "***" : "NO DEFINIDO");
console.log("🔍 DB_USER:", process.env.DB_USER || "NO DEFINIDO");
console.log("🔍 DB_NAME:", process.env.DB_NAME || "NO DEFINIDO");

import express from "express";
import viewEngine from "./config/viewEngine.js";
import initWebRoutes from "./routes/web.js";
import bodyParser from "body-parser";

import apiRouter from "./routes/api.js";
import { testConnection } from "./config/db.js";
import { syncModels } from "./models/index.js";
import { initRedis } from "./services/sessionService.js";

const app = express();

// Configurar motor de vistas
viewEngine(app);

// Middleware para analizar JSON y formularios
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

// Inicializar rutas web (homepage + webhook)
initWebRoutes(app);

// Mount API routes under /api
app.use("/api", apiRouter);

// Inicializar conexión a BD y sincronizar modelos y Redis
(async () => {
  try {
    await testConnection();
    await initRedis();
    await syncModels({ alter: true }); // ajustar según necesidades (false en producción)
  } catch (err) {
    console.error("❌ Error iniciando DB/Redis:", err);
    // continuar para propósitos de debug local
  }
})();

const PORT = process.env.PORT || 8080;

app.listen(PORT, () => {
  console.log(`Servidor corriendo en puerto ${PORT}`);
});