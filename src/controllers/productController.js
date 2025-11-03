// src/controllers/productController.js
import { Product } from "../models/index.js";

export const createProduct = async (req, res) => {
  try {
    const { name, description, price, sku, stock } = req.body;
    if (!name || price === undefined) {
      return res.status(400).json({ error: "name y price son requeridos" });
    }
    const product = await Product.create({ name, description, price, sku, stock });
    return res.status(201).json(product);
  } catch (err) {
    console.error("createProduct error:", err);
    return res.status(500).json({ error: "Error creando producto" });
  }
};

export const getProducts = async (req, res) => {
  try {
    const products = await Product.findAll();
    return res.json(products);
  } catch (err) {
    console.error("getProducts error:", err);
    return res.status(500).json({ error: "Error obteniendo productos" });
  }
};

export const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const product = await Product.findByPk(id);
    if (!product) return res.status(404).json({ error: "Producto no encontrado" });
    return res.json(product);
  } catch (err) {
    console.error("getProductById error:", err);
    return res.status(500).json({ error: "Error obteniendo producto" });
  }
};

export const updateProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const [updated] = await Product.update(req.body, { where: { id } });
    if (!updated) return res.status(404).json({ error: "Producto no encontrado" });
    const product = await Product.findByPk(id);
    return res.json(product);
  } catch (err) {
    console.error("updateProduct error:", err);
    return res.status(500).json({ error: "Error actualizando producto" });
  }
};

export const deleteProduct = async (req, res) => {
  try {
    const { id } = req.params;
    const deleted = await Product.destroy({ where: { id } });
    if (!deleted) return res.status(404).json({ error: "Producto no encontrado" });
    return res.json({ message: "Producto eliminado" });
  } catch (err) {
    console.error("deleteProduct error:", err);
    return res.status(500).json({ error: "Error eliminando producto" });
  }
};