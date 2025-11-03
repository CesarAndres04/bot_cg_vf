import dotenv from "dotenv";
import express from "express";
import viewEngine from "./config/viewEngine.js";
import initWebRoutes from "./routes/web.js";
import bodyParser from "body-parser";

import apiRouter from "./routes/api.js";
import { testConnection } from "./config/db.js";
import { syncModels } from "./models/index.js";
import { initRedis } from "./services/sessionService.js";

dotenv.config();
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