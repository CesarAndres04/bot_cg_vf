const postWebhook = (req, res) => {
  const body = req.body;

  // Log corto para depuración (no vuelques todo en producción)
  try {
    console.log('Webhook received body:', JSON.stringify(body).slice(0, 2000));
  } catch (e) {
    console.log('Webhook received (unserializable body)');
  }

  if (body.object === "page") {
    // Cada entry puede contener múltiples eventos de messaging
    body.entry.forEach((entry) => {
      if (entry.messaging && Array.isArray(entry.messaging)) {
        entry.messaging.forEach((messagingEvent) => {
          const sender_psid = messagingEvent && messagingEvent.sender && messagingEvent.sender.id;
          if (sender_psid) {
            console.log("Sender PSID:", sender_psid);
            // Aquí podrías guardar el PSID en tu base de datos o llamar a otra función
          } else {
            console.log('No sender PSID found in messagingEvent:', JSON.stringify(messagingEvent).slice(0, 1000));
          }
        });
      } else {
        console.log('No messaging array in entry:', JSON.stringify(entry).slice(0, 500));
      }
    });

    // Responde 200 OK a Meta
    res.status(200).send("EVENT_RECEIVED");
  } else {
    // No viene de una suscripción de página
    res.sendStatus(404);
  }
};

const getWebhook = (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("WEBHOOK_VERIFIED");
      res.status(200).send(challenge);
    } else {
      res.sendStatus(403);
    }
  }
};

export default { postWebhook, getWebhook };