// src/models/Faq.js
export default (sequelize, DataTypes) => {
  const Faq = sequelize.define(
    "faqs",
    {
      id: {
        type: DataTypes.INTEGER.UNSIGNED,
        primaryKey: true,
        autoIncrement: true
      },
      question: {
        type: DataTypes.TEXT,
        allowNull: true
      },
      answer: {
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
  return Faq;
};