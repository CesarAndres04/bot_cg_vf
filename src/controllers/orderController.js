// src/controllers/orderController.js
import { Order, OrderItem, Product } from "../models/index.js";
import { sequelize } from "../config/db.js";

/**
 * Crea un pedido a partir de items: [{ product_id, quantity }]
 * Body esperado:
 * { user_id (opcional), items: [...], address, phone, notes }
 */
export const createOrder = async (req, res) => {
  const t = await sequelize.transaction();
  try {
    const { user_id = null, items = [], address = null, phone = null, notes = null } = req.body;
    if (!items || !Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return res.status(400).json({ error: "items es requerido y debe ser un arreglo" });
    }

    // Crear pedido preliminar con total 0
    const createdOrder = await Order.create(
      { user_id, total: 0, status: "pending", address, phone, notes },
      { transaction: t }
    );

    let total = 0;
    const createdItems = [];

    // Procesar cada item con bloqueo en la fila del producto
    for (const it of items) {
      const product = await Product.findByPk(it.product_id, { transaction: t, lock: true });
      if (!product) {
        await t.rollback();
        return res.status(400).json({ error: `Producto ${it.product_id} no encontrado` });
      }

      const quantity = parseInt(it.quantity, 10) || 1;
      if (product.stock < quantity) {
        await t.rollback();
        return res.status(400).json({ error: `Stock insuficiente para ${product.name}` });
      }

      const unit_price = parseFloat(product.price);
      total += unit_price * quantity;

      // Crear order_item
      const orderItem = await OrderItem.create(
        {
          order_id: createdOrder.id,
          product_id: product.id,
          quantity,
          unit_price
        },
        { transaction: t }
      );
      createdItems.push(orderItem);

      // Reducir stock y guardar
      product.stock = product.stock - quantity;
      await product.save({ transaction: t });
    }

    // Actualizar total del pedido
    createdOrder.total = total;
    await createdOrder.save({ transaction: t });

    await t.commit();

    // Recuperar pedido con items para respuesta
    const orderWithItems = await Order.findByPk(createdOrder.id, {
      include: [{ model: OrderItem }],
    });

    return res.status(201).json({ order: orderWithItems });
  } catch (err) {
    console.error("createOrder error:", err);
    try {
      await t.rollback();
    } catch (rollbackErr) {
      console.error("rollback error:", rollbackErr);
    }
    return res.status(500).json({ error: "Error creando pedido" });
  }
};

export const getOrders = async (req, res) => {
  try {
    const orders = await Order.findAll();
    return res.json(orders);
  } catch (err) {
    console.error("getOrders error:", err);
    return res.status(500).json({ error: "Error obteniendo pedidos" });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const { id } = req.params;
    const order = await Order.findByPk(id, { include: [{ model: OrderItem }] });
    if (!order) return res.status(404).json({ error: "Pedido no encontrado" });
    return res.json(order);
  } catch (err) {
    console.error("getOrderById error:", err);
    return res.status(500).json({ error: "Error obteniendo pedido" });
  }
};