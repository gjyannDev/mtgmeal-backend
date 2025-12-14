import { Router } from "express";
import SalesController from "../controllers/sales.controllers";
import SalesService from "../services/sales.services";

const salesRouter = Router();

const salesService = new SalesService();
const salesController = new SalesController(salesService);

salesRouter.get(
  "/transactions",
  salesController.getSalesTransactionsController
);

export default salesRouter;
