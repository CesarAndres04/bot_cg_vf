// src/config/db.js
import { Sequelize } from "sequelize";

let sequelize = null;

function getSequelize() {
  if (!sequelize) {
    const DB_HOST = process.env.DB_HOST || "127.0.0.1";
    const DB_PORT = process.env.DB_PORT || 3306;
    const DB_NAME = process.env.DB_NAME || "ferreteria";
    const DB_USER = process.env.DB_USER || "root";
    const DB_PASS = process.env.DB_PASS || "";

    console.log("🔍 [db.js] DB_PASS length:", DB_PASS ? DB_PASS.length : 0);
    console.log("🔍 [db.js] DB_PASS value:", DB_PASS ? "***" : "EMPTY");
    console.log("🔍 [db.js] Creating Sequelize with:", { DB_HOST, DB_PORT, DB_NAME, DB_USER, passwordProvided: !!DB_PASS });

    sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
      host: DB_HOST,
      port: DB_PORT,
      dialect: "mysql",
      logging: process.env.NODE_ENV === "development" ? console.log : false,
      pool: {
        max: 10,
        min: 0,
        acquire: 30000,
        idle: 10000
      },
      define: {
        // Prevent Sequelize from pluralizing table names automatically
        freezeTableName: true
      }
    });
  }
  return sequelize;
}

async function testConnection() {
  try {
    const seq = getSequelize();
    await seq.authenticate();
    console.log("✅ Conexión a la base de datos MySQL establecida correctamente.");
  } catch (error) {
    console.error("❌ No se pudo conectar a la base de datos:", error);
    throw error;
  }
}

// Para compatibilidad con código existente, exportar sequelize como getter
export { getSequelize as sequelize, testConnection };