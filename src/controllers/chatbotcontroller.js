const postWebhook = (req, res) => {
  const body = req.body;

  // Log completo del body para ver exactamente qué envía Facebook
  console.log('💬 Webhook POST body completo:', JSON.stringify(body, null, 2));

  if (body.object === "page") {
    // Validar que entry existe y es array
    if (!body.entry || !Array.isArray(body.entry)) {
      console.log('⚠️ No hay array entry en el body');
      res.sendStatus(404);
      return;
    }

    body.entry.forEach((entry) => {
      console.log('📝 Procesando entry:', JSON.stringify(entry, null, 2));

      // 1. Buscar PSID en messaging (mensajes normales)
      if (entry.messaging && Array.isArray(entry.messaging)) {
        entry.messaging.forEach((messagingEvent) => {
          const sender_psid = messagingEvent && messagingEvent.sender && messagingEvent.sender.id;
          if (sender_psid) {
            console.log("✅ PSID encontrado en messaging:", sender_psid);
            // Aquí podrías guardar el PSID en tu base de datos o llamar a otra función
          }
        });
      }

      // 2. Buscar PSID en standby (handover protocol)
      if (entry.standby && Array.isArray(entry.standby)) {
        entry.standby.forEach((standbyEvent) => {
          const sender_psid = standbyEvent && standbyEvent.sender && standbyEvent.sender.id;
          if (sender_psid) {
            console.log("✅ PSID encontrado en standby:", sender_psid);
          }
        });
      }

      // 3. Buscar en changes (eventos de página)
      if (entry.changes && Array.isArray(entry.changes)) {
        entry.changes.forEach((change) => {
          if (change.value && change.value.from && change.value.from.id) {
            console.log("✅ ID encontrado en changes:", change.value.from.id);
          }
        });
      }

      // Si no encontramos el PSID en ningún lugar conocido, loguear entry para análisis
      if (!entry.messaging && !entry.standby && !entry.changes) {
        console.log('⚠️ Entry sin messaging/standby/changes:', JSON.stringify(entry, null, 2));
      }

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