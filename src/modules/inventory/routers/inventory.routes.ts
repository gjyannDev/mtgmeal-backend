import { Router } from "express";
import {
  ValidatePartEnum,
  validateRequest,
} from "../../../middleware/validate-request.middleware";
import InventoryController from "../controllers/inventory.controller";
import { CreateItemSchema } from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import InventoryService from "../services/inventory.services";

const inventoryRouter = Router();
const itemRepository = new ItemRepository();
const inventoryService = new InventoryService(itemRepository);
const inventoryController = new InventoryController(inventoryService);

inventoryRouter.post(
  "/inventory-items",
  validateRequest(
    CreateItemSchema,
    ValidatePartEnum.Body
  ),
  inventoryController.createItemController
);

export default inventoryRouter;
