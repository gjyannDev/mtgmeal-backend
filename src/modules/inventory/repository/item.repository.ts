import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import { FindByIdAndUpdateParams } from "../../../shared/types/db-types";
import ItemModel from "../models/items.model";
import { IItemsDocument } from "../types/inventory.types";

export default class ItemRepository extends BaseRepository<IItemsDocument> {
  constructor(model: Model<IItemsDocument> = ItemModel) {
    super(model);
  }

  isItemExisting = async (filter: { itemName: string }) => {
    return this.findOne({ filter });
  };

  createItem = async (
    data: Partial<IItemsDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };
}
