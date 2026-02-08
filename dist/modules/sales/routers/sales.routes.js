"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const express_1 = require("express");
const sales_controllers_1 = __importDefault(require("../controllers/sales.controllers"));
const sales_services_1 = __importDefault(require("../services/sales.services"));
const salesRouter = (0, express_1.Router)();
const salesService = new sales_services_1.default();
const salesController = new sales_controllers_1.default(salesService);
salesRouter.get("/transactions", salesController.getSalesTransactionsController);
salesRouter.get("/analytics", salesController.getAllAnalyticsController);
salesRouter.get("/analytics/total-revenue", salesController.getTotalRevenueController);
salesRouter.get("/analytics/revenue-by-period", salesController.getRevenueByPeriodController);
salesRouter.get("/analytics/daily-sales", salesController.getDailySalesController);
salesRouter.get("/analytics/top-meal-plans", salesController.getTopMealPlansController);
salesRouter.get("/analytics/most-active-customers", salesController.getMostActiveCustomersController);
exports.default = salesRouter;
