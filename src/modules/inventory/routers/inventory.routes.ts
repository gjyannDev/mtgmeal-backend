import { Router } from "express";
import { validateRequest } from "../../../middleware/validate-request.middleware";
import InventoryController from "../controllers/inventory.controller";
import {
  CreateItemSchema,
  UpdateItemParamsSchema,
  UpdateItemSchema,
} from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import InventoryService from "../services/inventory.services";

const inventoryRouter = Router();
const itemRepository = new ItemRepository();
const inventoryService = new InventoryService(itemRepository);
const inventoryController = new InventoryController(inventoryService);

//TODO: need to make sure that you cannot delete items that is used by meal library
//Post
inventoryRouter.post(
  "/inventory-items/create",
  validateRequest({
    body: CreateItemSchema,
  }),
  inventoryController.createItemController
);

//Update
inventoryRouter.patch(
  "/inventory-items/:id/update",
  validateRequest({
    body: UpdateItemSchema,
    params: UpdateItemParamsSchema,
  }),
  inventoryController.updateItemController
);

//Soft delete
inventoryRouter.patch(
  "/inventory-items/:id/delete",
  validateRequest({
    params: UpdateItemParamsSchema,
  }),
  inventoryController.deleteItemController
);

export default inventoryRouter;
