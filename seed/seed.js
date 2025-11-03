// src/seed/seed.js
import dotenv from "dotenv";
dotenv.config();

import { syncModels, Product, Faq } from "../models/index.js";
import { sequelize } from "../config/db.js";

const products = [
  { name: "Cemento Portland Tipo I (Bolsa 42.5 kg)", description: "Cemento de alta resistencia ideal para estructuras, muros y pisos.", price: 28.5, sku: "CEM-001", stock: 120 },
  { name: "Fierro Corrugado 1/2\" x 9 m", description: "Varilla de acero corrugado para refuerzo de concreto en obras de construcción.", price: 32.0, sku: "FER-001", stock: 200 },
  { name: "Clavo de acero 2” (caja x 1 kg)", description: "Clavos galvanizados para carpintería y estructuras livianas.", price: 9.9, sku: "CLV-002", stock: 150 },
  { name: "Pintura Látex Blanca 1 galón", description: "Pintura de acabado mate para interiores, de fácil aplicación y secado rápido.", price: 45.0, sku: "PTA-001", stock: 60 },
  { name: "Brocha de 2” de cerda sintética", description: "Brocha económica y duradera, ideal para pintura en muros y superficies lisas.", price: 8.5, sku: "BRU-002", stock: 80 },
  { name: "Taladro Percutor 1/2” 710W (Truper)", description: "Taladro eléctrico de doble función con mango auxiliar.", price: 189.0, sku: "TAL-001", stock: 25 },
  { name: "Cinta Métrica de 5 metros", description: "Cinta de acero retráctil con gancho imantado y carcasa ergonómica.", price: 17.0, sku: "CTR-005", stock: 100 },
  { name: "Llave Stillson 14” (ajustable)", description: "Llave ajustable para tuberías metálicas, de cuerpo robusto y dientes templados.", price: 46.0, sku: "LLV-014", stock: 40 },
  { name: "Guantes de Seguridad de Nitrilo (par)", description: "Guantes resistentes a cortes y productos químicos, ideales para trabajos industriales.", price: 11.5, sku: "GUA-001", stock: 300 },
  { name: "Foco LED 12W rosca E27 (luz fría)", description: "Foco LED de bajo consumo y larga duración.", price: 7.9, sku: "FOC-012", stock: 500 }
];

const faqs = [
  { question: "¿Qué es el fierro corrugado y para qué se utiliza en construcción?", answer: "El fierro corrugado es una varilla de acero con relieves en su superficie que mejora la adherencia al concreto. Se usa como refuerzo estructural en columnas, vigas y losas." },
  { question: "¿Cuál es el horario de atención?", answer: "Atendemos de lunes a sábado entre 8:00 a.m. y 6:00 p.m." },
  { question: "¿La ferretería ofrece servicio de entrega a domicilio?", answer: "Sí, ofrecemos servicio de entrega a domicilio." },
  { question: "¿Qué métodos de pago aceptan?", answer: "Aceptamos transferencias, Yape y Plin." }
];

async function run() {
  try {
    await sequelize.authenticate();
    console.log("✅ DB conectada");
    await syncModels({ alter: true });

    // Productos
    for (const p of products) {
      await Product.upsert(p); // upsert para evitar duplicados al correr varias veces
      console.log("Seed producto:", p.name);
    }

    // FAQs (si existe modelo Faq)
    if (typeof Faq !== "undefined") {
      for (const f of faqs) {
        await Faq.upsert(f);
        console.log("Seed faq:", f.question);
      }
    }

    console.log("✅ Seed completado.");
    process.exit(0);
  } catch (err) {
    console.error("❌ Seed error:", err);
    process.exit(1);
  }
}

run();