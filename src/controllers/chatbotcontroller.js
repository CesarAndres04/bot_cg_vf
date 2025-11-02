const postWebhook = (req, res) => {
  const body = req.body;

  // Verificar que es un evento de página
  if (body.object === "page") {
    body.entry.forEach(function (entry) {
      // Procesar cada mensaje en el entry
      if (entry.messaging) {
        entry.messaging.forEach(event => {
          const sender_psid = event.sender.id;
          
          // Si hay un mensaje de texto
          if (event.message && event.message.text) {
            console.log('\n📱 Nuevo Mensaje ───────────────────');
            console.log(`👤 De: ${sender_psid}`);
            console.log(`💬 Mensaje: "${event.message.text}"`);
            console.log(`⌚ Hora: ${new Date(event.timestamp).toLocaleString()}`);
            console.log('──────────────────────────────────────\n');

            // Aquí puedes añadir la lógica para responder al mensaje
            // handleMessage(sender_psid, event.message);
          }
          
          // Si hay un postback (respuesta a botones)
          if (event.postback) {
            console.log('\n🔄 Nuevo Postback ─────────────────');
            console.log(`👤 De: ${sender_psid}`);
            console.log(`🎯 Payload: ${event.postback.payload}`);
            console.log('──────────────────────────────────────\n');

            // Aquí puedes añadir la lógica para manejar postbacks
            // handlePostback(sender_psid, event.postback);
          }
        });
      }
    });

    // Responde 200 OK a Meta
    res.status(200).send("EVENT_RECEIVED");
  } else {
    // Si no es un evento de página, responde 404
    console.log('❌ Evento no reconocido:', body.object);
    res.sendStatus(404);
  }
};

const getWebhook = (req, res) => {
  // Your verify token. Should be a random string.
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

  // Parse the query params
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  // Checks if a token and mode is in the query string of the request
  if (mode && token) {
    // Checks the mode and token sent is correct
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("WEBHOOK_VERIFIED");
      res.status(200).send(challenge);
    } else {
      // Responds with '403 Forbidden' if verify tokens do not match
      res.sendStatus(403);
    }
  }
};

// ✅ exportación en formato ES Modules
export default { postWebhook, getWebhook };