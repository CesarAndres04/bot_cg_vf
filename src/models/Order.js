// src/models/Order.js
export default (sequelize, DataTypes) => {
  const Order = sequelize.define(
    "orders",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
      },
      user_id: {
        type: DataTypes.INTEGER.UNSIGNED,
        allowNull: true
      },
      total: {
        type: DataTypes.DECIMAL(12, 2),
        allowNull: true
      },
      status: {
        type: DataTypes.STRING(50),
        defaultValue: "pending"
      },
      address: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      phone: {
        type: DataTypes.STRING(50),
        allowNull: true
      },
      notes: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      created_at: {
        type: DataTypes.DATE,
        defaultValue: DataTypes.NOW
      }
    },
    {
      timestamps: false
    }
  );
  return Order;
};