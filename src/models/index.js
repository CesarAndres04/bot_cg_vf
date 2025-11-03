// src/models/index.js
import { sequelize as getSequelize } from "../config/db.js";
import { DataTypes } from "sequelize";

import defineUser from "./Users.js";
import defineProduct from "./Product.js";
import defineOrder from "./Order.js";
import defineOrderItem from "./OrderItem.js";
import defineQuote from "./Quote.js";
import defineInteraction from "./Interaction.js";
import defineFaq from "./Faq.js";

let modelsInitialized = false;
let sequelize = null;
let User, Product, Order, OrderItem, Quote, Interaction, Faq;

function initModels() {
  if (!modelsInitialized) {
    sequelize = getSequelize();
    User = defineUser(sequelize, DataTypes);
    Product = defineProduct(sequelize, DataTypes);
    Order = defineOrder(sequelize, DataTypes);
    OrderItem = defineOrderItem(sequelize, DataTypes);
    Quote = defineQuote(sequelize, DataTypes);
    Interaction = defineInteraction(sequelize, DataTypes);
    Faq = defineFaq(sequelize, DataTypes);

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

    modelsInitialized = true;
  }
  return { sequelize, User, Product, Order, OrderItem, Quote, Interaction, Faq };
}

// Exportar getters que inicializan los modelos bajo demanda
export function getModels() {
  initModels();
  return { sequelize, User, Product, Order, OrderItem, Quote, Interaction, Faq };
}

// Para compatibilidad con imports existentes
export { sequelize, User, Product, Order, OrderItem, Quote, Interaction, Faq };

export async function syncModels({ alter = true } = {}) {
  // alter: true actualizará tablas para adaptarlas a los modelos (no borrar datos)
  initModels();
  await sequelize.sync({ alter });
  console.log("✅ Modelos sincronizados con la base de datos.");
}