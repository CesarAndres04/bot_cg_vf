// src/models/Quote.js
export default (sequelize, DataTypes) => {
  const Quote = sequelize.define(
    "quotes",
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
      items: {
        type: DataTypes.JSON,
        allowNull: true
      },
      total: {
        type: DataTypes.DECIMAL(12, 2),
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
  return Quote;
};