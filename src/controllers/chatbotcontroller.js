const postWebhook = (req, res) => {
  const body = req.body;

  // Verificar que es un evento de página
  if (body.object === "page") {
    body.entry.forEach(function (entry) {
      // Gets the body of the webhook event
      let webhook_event = entry.messaging[0];
      console.log(webhook_event);

      // Get the sender PSID
      let sender_psid = webhook_event.sender.id;
      console.log('Sender PSID: ' + sender_psid);

      // Check if the event is a message or postback and
      // pass the event to the appropriate handler function
      if (webhook_event.message) {
        handleMessage(sender_psid, webhook_event.message);
      } else if (webhook_event.postback) {
        handlePostback(sender_psid, webhook_event.postback);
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

// Maneja mensajes recibidos
function handleMessage(sender_psid, received_message) {
  let response;

  // Check if the message contains text
  if (received_message.text) {
    // Create the payload for a basic text message
    response = {
      text: `You sent the message: "${received_message.text}". Now send me an image!`
    };
  }

  // Sends the response message
  callSendAPI(sender_psid, response);
}

import request from 'request';

// Dummy para evitar error si no existe
function callSendAPI(sender_psid, response) {
  // Construct the message body
  let request_body = {
    recipient: {
      id: sender_psid
    },
    message: response
  };

  console.log('➡️ Enviando request a Messenger API:');
  console.log('Request body:', JSON.stringify(request_body, null, 2));
  console.log('Usando token:', process.env.FB_PAGE_TOKEN ? '[OK]' : '[NO DEFINIDO]');

  // Send the HTTP request to the Messenger Platform
  request({
    uri: 'https://graph.facebook.com/v24.0/me/messages',
    qs: { access_token: process.env.FB_PAGE_TOKEN },
    method: 'POST',
    json: request_body
  }, (err, res, body) => {
    if (!err) {
      console.log('✅ message sent!');
      console.log('⬅️ Facebook response status:', res && res.statusCode);
      console.log('⬅️ Facebook response body:', JSON.stringify(body, null, 2));
    } else {
      console.error('❌ Unable to send message:', err);
      if (res) {
        console.error('⬅️ Facebook response status:', res.statusCode);
        console.error('⬅️ Facebook response body:', JSON.stringify(body, null, 2));
      }
    }
  }); 
}

const getWebhook = (req, res) => {
  // Your verify token. Should be a random string.
  const VERIFY_TOKEN = process.env.FACEBOOK_PAGE_ACCESS_TOKEN;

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