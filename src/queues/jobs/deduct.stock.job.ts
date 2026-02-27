import { Job } from "agenda";
import agenda from "@/queues/agenda.client";
import KitchenStockService from "@/modules/inventory/services/kitchen.stock.services";
import ItemRepository from "@/modules/inventory/repository/item.repository";
import OrderRepository from "@/modules/orders/repository/order.repository";
import KitchenStockRepository from "@/modules/inventory/repository/kitchen.stock.repository";
import InventoryDeductionRepository from "@/modules/inventory/repository/inventory.deduction.repository";
import NotificationRepository from "@/modules/notifications/repository/notification.repository";
import NotificationService from "@/modules/notifications/services/notification.services";
import NotificationHandler from "@/modules/notifications/services/handlers/notification.handler";
import { sseService } from "@/modules/notifications/config/sse.instance";

type DeductKitchenStockJobData = {
  kitchenDate?: string; // optional YYYY-MM-DD
};

const itemRepository = new ItemRepository();
const orderRepository = new OrderRepository();
const kitchenStockRepository = new KitchenStockRepository();
const inventoryDeductionRepository = new InventoryDeductionRepository();
const notificationRepository = new NotificationRepository();

const notificationService = new NotificationService(
  notificationRepository,
  sseService,
);
const notificationHandler = new NotificationHandler(notificationService);

const kitchenStockService = new KitchenStockService(
  kitchenStockRepository,
  itemRepository,
  orderRepository,
  inventoryDeductionRepository,
  notificationHandler,
);

agenda.define(
  "deduct daily kitchen stock",
  { concurrency: 1 },
  async (job: Job) => {
    const data = (job.attrs.data ?? {}) as DeductKitchenStockJobData;

    const result = await kitchenStockService.duductEndOfDayKitchenStock(
      data.kitchenDate as string,
    );

    console.log("Deduct result:", result);
  },
);
