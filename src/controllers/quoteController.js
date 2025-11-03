// src/controllers/quoteController.js
import { Quote, Product, User } from "../models/index.js";

/**
 * body: { user_id (opcional), items: [{ product_id, quantity }] }
 */
export const createQuote = async (req, res) => {
  try {
    const { user_id = null, items = [] } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      return res.status(400).json({ error: "items es requerido y debe ser un arreglo" });
    }

    // Calcular total y enriquecer items con unit_price y name
    let total = 0;
    const detailedItems = [];

    for (const it of items) {
      const product = await Product.findByPk(it.product_id);
      if (!product) return res.status(400).json({ error: `Producto ${it.product_id} no encontrado` });
      const unit_price = parseFloat(product.price);
      const quantity = parseInt(it.quantity) || 1;
      total += unit_price * quantity;
      detailedItems.push({
        product_id: product.id,
        name: product.name,
        unit_price,
        quantity
      });
    }

    const quote = await Quote.create({ user_id, items: detailedItems, total });
    return res.status(201).json(quote);
  } catch (err) {
    console.error("createQuote error:", err);
    return res.status(500).json({ error: "Error creando cotización" });
  }
};

export const getQuotes = async (req, res) => {
  try {
    const quotes = await Quote.findAll();
    return res.json(quotes);
  } catch (err) {
    console.error("getQuotes error:", err);
    return res.status(500).json({ error: "Error obteniendo cotizaciones" });
  }
};

export const getQuoteById = async (req, res) => {
  try {
    const { id } = req.params;
    const quote = await Quote.findByPk(id);
    if (!quote) return res.status(404).json({ error: "Cotización no encontrada" });
    return res.json(quote);
  } catch (err) {
    console.error("getQuoteById error:", err);
    return res.status(500).json({ error: "Error obteniendo cotización" });
  }
};