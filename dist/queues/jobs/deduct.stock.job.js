"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const agenda_client_1 = __importDefault(require("../../queues/agenda.client"));
const kitchen_stock_services_1 = __importDefault(require("../../modules/inventory/services/kitchen.stock.services"));
const item_repository_1 = __importDefault(require("../../modules/inventory/repository/item.repository"));
const order_repository_1 = __importDefault(require("../../modules/orders/repository/order.repository"));
const kitchen_stock_repository_1 = __importDefault(require("../../modules/inventory/repository/kitchen.stock.repository"));
const inventory_deduction_repository_1 = __importDefault(require("../../modules/inventory/repository/inventory.deduction.repository"));
const itemRepository = new item_repository_1.default();
const orderRepository = new order_repository_1.default();
const kitchenStockRepository = new kitchen_stock_repository_1.default();
const inventoryDeductionRepository = new inventory_deduction_repository_1.default();
const kitchenStockService = new kitchen_stock_services_1.default(kitchenStockRepository, itemRepository, orderRepository, inventoryDeductionRepository);
agenda_client_1.default.define("deduct daily kitchen stock", { concurrency: 1 }, async (job) => {
    const data = (job.attrs.data ?? {});
    const result = await kitchenStockService.duductEndOfDayKitchenStock(data.kitchenDate);
    console.log("Deduct result:", result);
});
