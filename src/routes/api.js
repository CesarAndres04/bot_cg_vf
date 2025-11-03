// src/routes/api.js
import express from "express";
import * as productCtrl from "../controllers/productController.js";
import * as quoteCtrl from "../controllers/quoteController.js";
import * as orderCtrl from "../controllers/orderController.js";
import * as interactionCtrl from "../controllers/interactionController.js";

const router = express.Router();

// Products
router.post("/products", productCtrl.createProduct);
router.get("/products", productCtrl.getProducts);
router.get("/products/:id", productCtrl.getProductById);
router.put("/products/:id", productCtrl.updateProduct);
router.delete("/products/:id", productCtrl.deleteProduct);

// Quotes
router.post("/quotes", quoteCtrl.createQuote);
router.get("/quotes", quoteCtrl.getQuotes);
router.get("/quotes/:id", quoteCtrl.getQuoteById);

// Orders
router.post("/orders", orderCtrl.createOrder);
router.get("/orders", orderCtrl.getOrders);
router.get("/orders/:id", orderCtrl.getOrderById);

// Interactions
router.post("/interactions", interactionCtrl.logInteraction);
router.get("/interactions", interactionCtrl.getInteractions);

export default router;