// src/config/db.js
import { Sequelize } from "sequelize";

const {
  DB_HOST = "127.0.0.1",
  DB_PORT = 3306,
  DB_NAME = "ferreteria",
  DB_USER = "root",
  DB_PASS = ""
} = process.env;

const sequelize = new Sequelize(DB_NAME, DB_USER, DB_PASS, {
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

async function testConnection() {
  try {
    await sequelize.authenticate();
    console.log("✅ Conexión a la base de datos MySQL establecida correctamente.");
  } catch (error) {
    console.error("❌ No se pudo conectar a la base de datos:", error);
    throw error;
  }
}

export { sequelize, testConnection };