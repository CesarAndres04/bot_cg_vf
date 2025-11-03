// src/controllers/chatbotcontroller.js
import request from "request";
import { analyzeMessageWithOpenAI, parseItemsFromText } from "../services/openaiService.js";
import { Product, Quote, Interaction, User } from "../models/index.js";

/**
 * Webhook POST (eventos entrantes de Messenger)
 */
const postWebhook = async (req, res) => {
  try {
    const body = req.body;

    if (body.object === "page") {
      for (const entry of body.entry || []) {
        if (!entry.messaging) continue;
        for (const webhook_event of entry.messaging) {
          console.log("➡️ Webhook event:", JSON.stringify(webhook_event, null, 2));
          const sender_psid = webhook_event.sender && webhook_event.sender.id;
          if (!sender_psid) continue;

          // Message events
          if (webhook_event.message) {
            await handleMessage(sender_psid, webhook_event.message);
          } else if (webhook_event.postback) {
            await handlePostback(sender_psid, webhook_event.postback);
          } else {
            console.log("Evento no manejado:", Object.keys(webhook_event));
          }
        }
      }
      return res.status(200).send("EVENT_RECEIVED");
    } else {
      console.log("❌ Evento no reconocido:", body.object);
      return res.sendStatus(404);
    }
  } catch (err) {
    console.error("❌ Error en postWebhook:", err);
    return res.sendStatus(500);
  }
};

/**
 * Manejo principal de mensajes
 */
async function handleMessage(sender_psid, received_message) {
  try {
    let text = received_message.text || "";
    if (!text && received_message.quick_reply && received_message.quick_reply.payload) {
      text = received_message.quick_reply.payload;
    }

    if (!text) {
      return callSendAPI(sender_psid, { text: "No entendí tu mensaje. ¿Puedes escribirlo nuevamente?" });
    }

    // 1) Analizar intención con OpenAI
    const { intent, answer } = await analyzeMessageWithOpenAI(text);

    // 2) Registrar interacción (entrada)
    await Interaction.create({
      sender_psid,
      message: text,
      response: null,
      intent
    }).catch((e) => console.error("error saving interaction:", e));

    // 3) Manejo por intención
    if (intent === "pregunta_producto") {
      // Buscar producto por nombre (simple LIKE)
      const q = text.replace(/[^\w\s]/gi, "").split(" ").slice(-4).join(" "); // heurística corta
      const product = await Product.findOne({
        where: {
          // Sequelize literal LIKE (case insensitive)
        },
      }).catch(() => null);

      // Mejor: buscar por LIKE en varios campos (raw query ligera)
      let productFound = null;
      try {
        const term = text.split(/[?,.!]/)[0].trim();
        productFound = await Product.findOne({
          where: sequelizeWhereLike("name", term)
        });
      } catch (e) {
        productFound = null;
      }

      if (productFound) {
        const respText = `Sí, tenemos ${productFound.name} a S/ ${productFound.price} (stock: ${productFound.stock})`;
        await Interaction.create({ sender_psid, message: text, response: respText, intent });
        return callSendAPI(sender_psid, { text: respText });
      } else {
        const fallback = answer || "No he encontrado ese producto. ¿Puedes indicar el nombre exacto o pedir una cotización?";
        await Interaction.create({ sender_psid, message: text, response: fallback, intent });
        return callSendAPI(sender_psid, { text: fallback });
      }
    }

    if (intent === "cotizar") {
      // Extraer items con OpenAI
      const items = await parseItemsFromText(text); // [{product,quantity},...]
      if (!items || items.length === 0) {
        const ask = "No logré identificar los productos con cantidades. ¿Puedes listar los productos como: 2x Cemento Portland, 3x Foco LED?";
        await Interaction.create({ sender_psid, message: text, response: ask, intent });
        return callSendAPI(sender_psid, { text: ask });
      }

      // Asignar productos desde BD, calcular total y crear Quote
      const detailedItems = [];
      let total = 0;
      for (const it of items) {
        // buscar por nombre con LIKE (simple)
        const nameTerm = it.product.replace(/["']/g, "").trim();
        const product = await Product.findOne({
          where: sequelizeWhereLike("name", nameTerm)
        });
        if (!product) {
          // intentar búsqueda por palabra clave tomando primer token
          const fallback = await Product.findOne({
            where: sequelizeWhereLike("name", nameTerm.split(" ")[0])
          });
          if (fallback) {
            const unit_price = parseFloat(fallback.price);
            const quantity = Number(it.quantity) || 1;
            total += unit_price * quantity;
            detailedItems.push({ product_id: fallback.id, name: fallback.name, unit_price, quantity });
            continue;
          }
          // producto no encontrado => devolver mensaje y pedir confirmación
          const msg = `No encontré el producto "${it.product}". Revisa el nombre o usa uno de nuestros nombres disponibles.`;
          await callSendAPI(sender_psid, { text: msg });
          await Interaction.create({ sender_psid, message: text, response: msg, intent });
          return;
        }
        const unit_price = parseFloat(product.price);
        const quantity = Number(it.quantity) || 1;
        total += unit_price * quantity;
        detailedItems.push({ product_id: product.id, name: product.name, unit_price, quantity });
      }

      const quote = await Quote.create({ user_id: null, items: detailedItems, total });
      const respSummary = `Cotización #${quote.id} creada. Total: S/ ${total.toFixed(2)}. Responde "CONFIRMAR ${quote.id}" si deseas convertirla en pedido.`;
      await Interaction.create({ sender_psid, message: text, response: respSummary, intent });
      return callSendAPI(sender_psid, { text: respSummary });
    }

    if (intent === "pedir") {
      // Si cliente manda "CONFIRMAR {quoteId}" o "quiero pedir..."
      const confirmMatch = text.trim().toUpperCase().match(/CONFIRMAR\s+(\d+)/);
      if (confirmMatch) {
        const quoteId = Number(confirmMatch[1]);
        const quote = await Quote.findByPk(quoteId);
        if (!quote) {
          const notf = `No encontré la cotización ${quoteId}.`;
          await Interaction.create({ sender_psid, message: text, response: notf, intent });
          return callSendAPI(sender_psid, { text: notf });
        }
        // Respuesta: pedir datos de entrega (nombre, celular, direccion)
        const askData = `Perfecto. Por favor indícanos: Nombre completo, número celular y dirección de entrega.`;
        await Interaction.create({ sender_psid, message: text, response: askData, intent });
        return callSendAPI(sender_psid, { text: askData });
      } else {
        // Si el mensaje incluye datos para crear pedido, simplificamos: pedimos confirmación
        const reply = "Para crear un pedido, primero genera una cotización o indica 'CONFIRMAR {id}'.";
        await Interaction.create({ sender_psid, message: text, response: reply, intent });
        return callSendAPI(sender_psid, { text: reply });
      }
    }

    if (intent === "horario") {
      const horario = "Nuestro horario de atención es de lunes a sábado, de 8:00 a.m. a 6:00 p.m.";
      await Interaction.create({ sender_psid, message: text, response: horario, intent });
      return callSendAPI(sender_psid, { text: horario });
    }

    // fallback general
    const fallbackMsg = answer || "Disculpa, no entendí. ¿Cómo puedo ayudarte?";
    await Interaction.create({ sender_psid, message: text, response: fallbackMsg, intent });
    return callSendAPI(sender_psid, { text: fallbackMsg });
  } catch (err) {
    console.error("❌ Error en handleMessage:", err);
    return callSendAPI(sender_psid, { text: "Ocurrió un error procesando tu mensaje. Intenta nuevamente más tarde." });
  }
}

/**
 * Manejo simple de postbacks
 */
async function handlePostback(sender_psid, postback) {
  console.log("⤴️ Postback received:", postback);
  const payload = postback.payload;
  const response = { text: `Postback recibido: ${payload}` };
  await Interaction.create({ sender_psid, message: JSON.stringify(postback), response: payload, intent: "postback" }).catch(() => {});
  callSendAPI(sender_psid, response);
}

/**
 * Helper: construir condición LIKE para Sequelize (portable)
 * Evita SQL injection usando replacements y Op.like en implementación real.
 * Aquí usamos raw for portability mínima; en producción usa Op.iLike / replacements.
 */
import { Op, literal } from "sequelize";
import { sequelize } from "../config/db.js";

function sequelizeWhereLike(field, term) {
  // Normalizar term
  const t = term.replace(/[^a-zA-Z0-9\s]/g, "").trim();
  return {
    [field]: {
      [Op.like]: `%${t}%`
    }
  };
}

/**
 * Enviar mensaje hacia Messenger (callSendAPI)
 */
function callSendAPI(sender_psid, response) {
  if (!response) {
    console.warn("⚠️ callSendAPI llamado con response vacío");
    return;
  }

  const request_body = {
    recipient: { id: sender_psid },
    message: response
  };

  console.log("➡️ Enviando request a Messenger API:");
  console.log("Request body:", JSON.stringify(request_body, null, 2));
  console.log("Usando token:", process.env.FACEBOOK_PAGE_ACCESS_TOKEN ? "[OK]" : "[NO DEFINIDO]");

  request(
    {
      uri: "https://graph.facebook.com/v24.0/me/messages",
      qs: { access_token: process.env.FACEBOOK_PAGE_ACCESS_TOKEN },
      method: "POST",
      json: request_body
    },
    (err, res, body) => {
      if (!err) {
        console.log("✅ message sent!");
      } else {
        console.error("❌ Unable to send message:", err);
      }
    }
  );
}

/**
 * Webhook GET (verificación)
 */
const getWebhook = (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (!VERIFY_TOKEN) {
    console.error("❌ VERIFY_TOKEN no está definido en variables de entorno.");
    return res.status(500).send("VERIFY_TOKEN no configurado");
  }

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("WEBHOOK_VERIFIED");
      return res.status(200).send(challenge);
    } else {
      return res.sendStatus(403);
    }
  } else {
    return res.sendStatus(400);
  }
};

export default { postWebhook, getWebhook };