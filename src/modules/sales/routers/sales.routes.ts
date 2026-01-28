import { Router } from "express";
import SalesController from "../controllers/sales.controllers";
import SalesService from "../services/sales.services";

const salesRouter = Router();

const salesService = new SalesService();
const salesController = new SalesController(salesService);

salesRouter.get(
  "/transactions",
  salesController.getSalesTransactionsController,
);

salesRouter.get("/analytics", salesController.getAllAnalyticsController);

salesRouter.get(
  "/analytics/total-revenue",
  salesController.getTotalRevenueController,
);

salesRouter.get(
  "/analytics/revenue-by-period",
  salesController.getRevenueByPeriodController,
);

salesRouter.get(
  "/analytics/daily-sales",
  salesController.getDailySalesController,
);

salesRouter.get(
  "/analytics/top-meal-plans",
  salesController.getTopMealPlansController,
);

salesRouter.get(
  "/analytics/most-active-customers",
  salesController.getMostActiveCustomersController,
);

export default salesRouter;
