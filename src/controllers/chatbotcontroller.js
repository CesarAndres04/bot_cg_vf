// src/controllers/chatbotcontroller.js
import request from "request";
import { analyzeMessageWithOpenAI, parseItemsFromText } from "../services/openaiService.js";
import { Product, Quote, Interaction } from "../models/index.js";
import { getSession, setSession, clearSession } from "../services/sessionService.js";
import { createOrderFromQuote } from "../services/orderService.js";
import { Op } from "sequelize";
import { sequelize } from "../config/db.js";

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
}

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

    text = text.trim();

    // Comprobar sesión existente
    const session = await getSession(sender_psid);

    // Si estamos esperando datos del usuario para confirmar una cotización
    if (session && session.state) {
      // flujo secuencial: awaiting_name -> awaiting_phone -> awaiting_address
      if (session.state === "awaiting_name") {
        session.temp = session.temp || {};
        session.temp.name = text;
        session.state = "awaiting_phone";
        await setSession(sender_psid, session);
        await Interaction.create({ sender_psid, message: text, response: "Solicitado teléfono", intent: "collect_name" }).catch(() => {});
        return callSendAPI(sender_psid, { text: "Perfecto, ahora indícanos tu número de celular." });
      }

      if (session.state === "awaiting_phone") {
        session.temp = session.temp || {};
        session.temp.phone = text;
        session.state = "awaiting_address";
        await setSession(sender_psid, session);
        await Interaction.create({ sender_psid, message: text, response: "Solicitado dirección", intent: "collect_phone" }).catch(() => {});
        return callSendAPI(sender_psid, { text: "Gracias. Finalmente, indícanos la dirección de entrega." });
      }

      if (session.state === "awaiting_address") {
        session.temp = session.temp || {};
        session.temp.address = text;
        // Tenemos todos los datos: proceder a crear pedido desde la cotización
        const quoteId = session.quoteId;
        const userData = {
          name: session.temp.name,
          phone: session.temp.phone,
          address: session.temp.address
        };

        await Interaction.create({ sender_psid, message: JSON.stringify(userData), response: `Creando pedido para cotización ${quoteId}`, intent: "creating_order" }).catch(() => {});

        const result = await createOrderFromQuote(quoteId, userData);

        if (!result.success) {
          await Interaction.create({ sender_psid, message: JSON.stringify(userData), response: `Error al crear pedido: ${result.error}`, intent: "order_error" }).catch(() => {});
          // limpiar sesión
          await clearSession(sender_psid);
          return callSendAPI(sender_psid, { text: `No se pudo crear el pedido: ${result.error}` });
        }

        // Pedido creado con éxito
        const order = result.order;
        const resp = `✅ Pedido creado (ID: ${order.id}). Total: S/ ${parseFloat(order.total).toFixed(2)}. Gracias por tu compra.`;
        await Interaction.create({ sender_psid, message: JSON.stringify(userData), response: resp, intent: "order_created" }).catch(() => {});

        // limpiar sesión
        await clearSession(sender_psid);
        return callSendAPI(sender_psid, { text: resp });
      }
    }

    // Si no estamos en flujo de datos, procesar normalmente con OpenAI
    const { intent, answer } = await analyzeMessageWithOpenAI(text);

    // Registrar interacción entrada
    await Interaction.create({
      sender_psid,
      message: text,
      response: null,
      intent
    }).catch((e) => console.error("error saving interaction:", e));

    // Manejo por intención
    if (intent === "pregunta_producto") {
      // Buscar producto por LIKE
      const term = text.replace(/[^\w\s]/gi, "").trim().split(" ").slice(-4).join(" ");
      let productFound = null;
      try {
        productFound = await Product.findOne({
          where: {
            name: { [Op.like]: `%${term}%` }
          }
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
      const items = await parseItemsFromText(text);
      if (!items || items.length === 0) {
        const ask = "No logré identificar los productos con cantidades. ¿Puedes listar los productos como: 2x Cemento Portland, 3x Foco LED?";
        await Interaction.create({ sender_psid, message: text, response: ask, intent });
        return callSendAPI(sender_psid, { text: ask });
      }

      const detailedItems = [];
      let total = 0;
      for (const it of items) {
        const nameTerm = (it.product || "").replace(/["']/g, "").trim();
        const product = await Product.findOne({
          where: { name: { [Op.like]: `%${nameTerm}%` } }
        });
        if (!product) {
          // no encontrado -> aviso al usuario
          const msg = `No encontré el producto "${it.product}". Revisa el nombre o usa uno de nuestros nombres disponibles.`;
          await Interaction.create({ sender_psid, message: text, response: msg, intent });
          await callSendAPI(sender_psid, { text: msg });
          return;
        }
        const unit_price = parseFloat(product.price);
        const quantity = Number(it.quantity) || 1;
        total += unit_price * quantity;
        detailedItems.push({ product_id: product.id, name: product.name, unit_price, quantity });
      }

      const quote = await Quote.create({ user_id: null, items: detailedItems, total });
      const respSummary = `Cotización #${quote.id} creada. Total: S/ ${total.toFixed(2)}. Responde "CONFIRMAR ${quote.id}" para convertirla en pedido.`;
      await Interaction.create({ sender_psid, message: text, response: respSummary, intent });

      // Guardar sesión simple informativa para ofrecer confirmación sin número
      const newSession = { state: null, quoteId: quote.id };
      await setSession(sender_psid, newSession);

      return callSendAPI(sender_psid, { text: respSummary });
    }

    if (intent === "pedir") {
      // Si cliente manda "CONFIRMAR {quoteId}" o solo "confirmar"
      const upper = text.toUpperCase();
      const confirmMatch = upper.match(/CONFIRMAR\s+(\d+)/);
      if (confirmMatch) {
        const quoteId = Number(confirmMatch[1]);
        // set session: start asking name
        const newSession = { state: "awaiting_name", quoteId, temp: {} };
        await setSession(sender_psid, newSession);
        await Interaction.create({ sender_psid, message: text, response: `Iniciando confirmación para cotización ${quoteId}`, intent: "confirm_start" }).catch(() => {});
        return callSendAPI(sender_psid, { text: "Perfecto. Para confirmar el pedido, por favor indícanos tu NOMBRE completo." });
      } else {
        const reply = "Para crear un pedido, responde con 'CONFIRMAR {id}' usando el id de la cotización que recibiste.";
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