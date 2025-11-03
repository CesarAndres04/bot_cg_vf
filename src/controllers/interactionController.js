// src/controllers/interactionController.js
import { Interaction } from "../models/index.js";

export const logInteraction = async (req, res) => {
  try {
    const { user_id = null, sender_psid = null, message = null, response = null, intent = null } = req.body;
    const inter = await Interaction.create({ user_id, sender_psid, message, response, intent });
    return res.status(201).json(inter);
  } catch (err) {
    console.error("logInteraction error:", err);
    return res.status(500).json({ error: "Error guardando interacción" });
  }
};

export const getInteractions = async (req, res) => {
  try {
    const inters = await Interaction.findAll();
    return res.json(inters);
  } catch (err) {
    console.error("getInteractions error:", err);
    return res.status(500).json({ error: "Error obteniendo interacciones" });
  }
};