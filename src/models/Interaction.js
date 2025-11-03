// src/models/Interaction.js
export default (sequelize, DataTypes) => {
  const Interaction = sequelize.define(
    "interactions",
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
      sender_psid: {
        type: DataTypes.STRING(200),
        allowNull: true
      },
      message: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      response: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      intent: {
        type: DataTypes.STRING(200),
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
  return Interaction;
};