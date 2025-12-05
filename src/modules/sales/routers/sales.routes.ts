import { Router } from "express";
import { getSalesTransactionsController } from "../controllers/sales.controllers";

const salesRouter = Router();

salesRouter.get("/transactions", getSalesTransactionsController)

export default salesRouter;
