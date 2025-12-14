import { Router } from "express";
import OrderController from "../controllers/orders.controller";
import OrderService from "../services/orders.services";

const ordersRouter = Router();

const orderService = new OrderService();
const orderController = new OrderController(orderService);

ordersRouter.get(
  "/get-orders",
  orderController.getDKVOrdersTableDataController
);

export default ordersRouter;
