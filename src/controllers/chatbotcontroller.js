// Controller mejorado para webhook de Messenger
import request from "request";

const postWebhook = (req, res) => {
  try {
    const body = req.body;

    // Verificar que es un evento de página
    if (body.object === "page") {
      // entry puede contener varios elementos
      body.entry.forEach(function (entry) {
        if (!entry.messaging || !Array.isArray(entry.messaging)) return;

        entry.messaging.forEach(function (webhook_event) {
          console.log("➡️ Webhook event:", JSON.stringify(webhook_event, null, 2));

          // Get the sender PSID
          const sender_psid = webhook_event.sender && webhook_event.sender.id;
          if (!sender_psid) {
            console.warn("⚠️ Evento sin sender PSID:", webhook_event);
            return;
          }
          console.log("Sender PSID:", sender_psid);

          // Check if the event is a message or postback and
          // pass the event to the appropriate handler function
          if (webhook_event.message) {
            handleMessage(sender_psid, webhook_event.message);
          } else if (webhook_event.postback) {
            handlePostback(sender_psid, webhook_event.postback);
          } else {
            console.log("Evento no manejado:", Object.keys(webhook_event));
          }
        });
      });

      // Responde 200 OK a Meta
      return res.status(200).send("EVENT_RECEIVED");
    } else {
      // Si no es un evento de página, responde 404
      console.log("❌ Evento no reconocido:", body.object);
      return res.sendStatus(404);
    }
  } catch (err) {
    console.error("❌ Error en postWebhook:", err);
    return res.sendStatus(500);
  }
};

// Maneja mensajes recibidos
function handleMessage(sender_psid, received_message) {
  let response;

  try {
    // Check if the message contains text
    if (received_message.text) {
      // Aquí iría la llamada al NLU / OpenAI para procesar la intención.
      // Por ahora, respuesta básica para pruebas:
      response = {
        text: `Recibí tu mensaje: "${received_message.text}". En breve te respondo con más detalle.`
      };
    } else if (received_message.attachments) {
      // Manejo simple de attachments
      response = { text: "Gracias por el archivo. Actualmente no procesamos multimedia en esta demo." };
    } else {
      response = { text: "No entendí tu mensaje. ¿Puedes reformularlo?" };
    }

    // Sends the response message
    callSendAPI(sender_psid, response);
  } catch (err) {
    console.error("❌ Error en handleMessage:", err);
    callSendAPI(sender_psid, { text: "Ocurrió un error procesando tu mensaje. Intenta nuevamente más tarde." });
  }
}

// Maneja postbacks (botones)
function handlePostback(sender_psid, postback) {
  console.log("⤴️ Postback received:", postback);
  // Ejemplo simple:
  const payload = postback.payload;
  let response = { text: `Postback recibido: ${payload}` };
  callSendAPI(sender_psid, response);
}

// Enviar mensaje a la API de Messenger
function callSendAPI(sender_psid, response) {
  if (!response) {
    console.warn("⚠️ callSendAPI llamado con response vacío");
    return;
  }

  // Construct the message body
  const request_body = {
    recipient: { id: sender_psid },
    message: response
  };

  console.log("➡️ Enviando request a Messenger API:");
  console.log("Request body:", JSON.stringify(request_body, null, 2));
  console.log("Usando token:", process.env.FACEBOOK_PAGE_ACCESS_TOKEN ? "[OK]" : "[NO DEFINIDO]");

  // Send the HTTP request to the Messenger Platform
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
        console.log("⬅️ Facebook response status:", res && res.statusCode);
        console.log("⬅️ Facebook response body:", JSON.stringify(body, null, 2));
      } else {
        console.error("❌ Unable to send message:", err);
        if (res) {
          console.error("⬅️ Facebook response status:", res.statusCode);
          console.error("⬅️ Facebook response body:", JSON.stringify(body, null, 2));
        }
      }
    }
  );
}

const getWebhook = (req, res) => {
  // Token de verificación configurado en .env (VERIFY_TOKEN)
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

  // Parse the query params
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  // Comprueba que exista token de verificación en entorno
  if (!VERIFY_TOKEN) {
    console.error("❌ VERIFY_TOKEN no está definido en las variables de entorno.");
    return res.status(500).send("VERIFY_TOKEN no configurado en el servidor.");
  }

  // Checks if a token and mode is in the query string of the request
  if (mode && token) {
    // Checks the mode and token sent is correct
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("WEBHOOK_VERIFIED");
      return res.status(200).send(challenge);
    } else {
      // Responds with '403 Forbidden' if verify tokens do not match
      return res.sendStatus(403);
    }
  } else {
    return res.sendStatus(400);
  }
};

// ✅ exportación en formato ES Modules
export default { postWebhook, getWebhook };