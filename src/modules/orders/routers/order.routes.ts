import { Router } from "express";
import { getDKVOrdersTableDataController } from "../controllers/orders.controller";

const ordersRouter = Router();

ordersRouter.get("/get-orders", getDKVOrdersTableDataController)

export default ordersRouter;
