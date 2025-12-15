import AppErrorCode from "../../../constants/appErrorCode";
import { CONFLICT } from "../../../constants/httpStatusCode";
import BaseService from "../../../shared/BaseService";
import appAssert from "../../../utils/appAssert.utils";
import { ItemValueType } from "../inventory.schema";
import ItemRepository from "../repository/item.repository";
import { IItemsDocument } from "../types/inventory.types";

export default class InventoryService {
  private readonly itemCrud: BaseService<IItemsDocument>;

  constructor(private readonly itemRepository: ItemRepository) {
    this.itemCrud = new BaseService<IItemsDocument>(itemRepository);
  }

  createItem = async (data: ItemValueType) => {
    const isItemExisting = await this.itemRepository.isItemExisting({
      itemName: data.itemName,
    });
    appAssert(
      !isItemExisting,
      CONFLICT,
      "Item Name Already Exist.",
      AppErrorCode.ItemNameExist
    );

    const item = await this.itemRepository.createItem(data);

    const created = item
      ? item.createdAt.getTime() === item.updatedAt.getTime()
      : false;

    return {
      item,
      created
    }
  };
}
