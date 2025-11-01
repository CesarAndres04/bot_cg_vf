import express from "express";
import homepageController from "../controllers/homepagecontroller.js"; 
import chatBotController from "../controllers/chatbotcontroller.js";


const router = express.Router();

const initWebRoutes = (app) => {
  router.get("/", homepageController.getHomepage); 
  router.get("/webhook", chatBotController.getWebhook);
  router.post("/webhook", chatBotController.postWebhook);
  app.use("/", router);
};

export default initWebRoutes;