// src/services/orderService.js
import { sequelize, User, Product, Order, OrderItem, Quote } from "../models/index.js";

/**
 * Crea un pedido a partir de una cotización existente.
 * userData: { name, phone, address }
 * Retorna { success: true, order } o { success: false, error: '...' }
 */
export async function createOrderFromQuote(quoteId, userData) {
  const t = await sequelize.transaction();
  try {
    const quote = await Quote.findByPk(quoteId, { transaction: t });
    if (!quote) {
      await t.rollback();
      return { success: false, error: "Cotización no encontrada" };
    }

    const items = quote.items || [];
    if (!Array.isArray(items) || items.length === 0) {
      await t.rollback();
      return { success: false, error: "Cotización no tiene items" };
    }

    // Buscar o crear user por teléfono si disponible
    let user = null;
    if (userData.phone) {
      user = await User.findOne({ where: { phone: userData.phone }, transaction: t });
    }
    if (!user) {
      user = await User.create({ name: userData.name || null, phone: userData.phone || null }, { transaction: t });
    }

    // Crear pedido preliminar
    const order = await Order.create(
      {
        user_id: user.id,
        total: 0,
        status: "confirmed",
        address: userData.address || null,
        phone: userData.phone || null,
        notes: null
      },
      { transaction: t }
    );

    let total = 0;
    // Procesar items: verificar stock, crear OrderItem y decrementar stock
    for (const it of items) {
      const productId = it.product_id || it.productId || null;
      if (!productId) {
        await t.rollback();
        return { success: false, error: `Item en cotización sin product_id: ${JSON.stringify(it)}` };
      }
      const qty = Number(it.quantity) || 1;
      const product = await Product.findByPk(productId, { transaction: t, lock: true });
      if (!product) {
        await t.rollback();
        return { success: false, error: `Producto ${productId} no encontrado` };
      }
      if (product.stock < qty) {
        await t.rollback();
        return { success: false, error: `Stock insuficiente para ${product.name}` };
      }

      const unit_price = parseFloat(product.price);
      total += unit_price * qty;

      await OrderItem.create(
        {
          order_id: order.id,
          product_id: product.id,
          quantity: qty,
          unit_price
        },
        { transaction: t }
      );

      product.stock = product.stock - qty;
      await product.save({ transaction: t });
    }

    order.total = total;
    await order.save({ transaction: t });

    await t.commit();

    const orderWithItems = await Order.findByPk(order.id, { include: [{ model: OrderItem }] });
    return { success: true, order: orderWithItems };
  } catch (err) {
    console.error("createOrderFromQuote error:", err);
    try {
      await t.rollback();
    } catch (rb) {
      console.error("rollback error:", rb);
    }
    return { success: false, error: "Error creando pedido" };
  }
}