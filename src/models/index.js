// src/models/index.js
import { sequelize } from "../config/db.js";
import { DataTypes } from "sequelize";

import defineUser from "./Users.js";
import defineProduct from "./Product.js";
import defineOrder from "./Order.js";
import defineOrderItem from "./OrderItem.js";
import defineQuote from "./Quote.js";
import defineInteraction from "./Interaction.js";
import defineFaq from "./Faq.js";

const User = defineUser(sequelize, DataTypes);
const Product = defineProduct(sequelize, DataTypes);
const Order = defineOrder(sequelize, DataTypes);
const OrderItem = defineOrderItem(sequelize, DataTypes);
const Quote = defineQuote(sequelize, DataTypes);
const Interaction = defineInteraction(sequelize, DataTypes);
const Faq = defineFaq(sequelize, DataTypes);

// Asociaciones
User.hasMany(Order, { foreignKey: "user_id" });
Order.belongsTo(User, { foreignKey: "user_id" });

Order.hasMany(OrderItem, { foreignKey: "order_id" });
OrderItem.belongsTo(Order, { foreignKey: "order_id" });

Product.hasMany(OrderItem, { foreignKey: "product_id" });
OrderItem.belongsTo(Product, { foreignKey: "product_id" });

User.hasMany(Quote, { foreignKey: "user_id" });
Quote.belongsTo(User, { foreignKey: "user_id" });

User.hasMany(Interaction, { foreignKey: "user_id" });
Interaction.belongsTo(User, { foreignKey: "user_id" });

export {
  sequelize,
  User,
  Product,
  Order,
  OrderItem,
  Quote,
  Interaction,
  Faq
};

export async function syncModels({ alter = true } = {}) {
  // alter: true actualizará tablas para adaptarlas a los modelos (no borrar datos)
  await sequelize.sync({ alter });
  console.log("✅ Modelos sincronizados con la base de datos.");
}