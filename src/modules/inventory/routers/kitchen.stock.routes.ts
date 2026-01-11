import { KitchenStockController } from "@/modules/inventory/controllers/kitchen.stock.controller";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import OrderRepository from "@/modules/orders/repository/order.repository";
import { Router } from "express";

const kitchenStockRouter = Router();

const kitchenStockRepository = new KitchenStockRepository();
const itemRepository = new ItemRepository();
const orderRepository = new OrderRepository();

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository
);

const kitchenStockController = new KitchenStockController(kitchenStockService);

kitchenStockRouter.get(
  "/kitchen-stock/aggregate",
  kitchenStockController.aggregateKitchenIngredientController
);

export default kitchenStockRouter;
