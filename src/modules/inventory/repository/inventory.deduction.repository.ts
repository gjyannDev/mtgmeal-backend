import { IInventoryDeductionRunDocument } from "@/modules/inventory/types/kitchen.stock.types";
import BaseRepository from "@/shared/BaseRepository";
import { Model } from "mongoose";
import InventoryDeductionRunModel from "@/modules/inventory/models/inventory.deduction-run.model";

export default class InventoryDeductionRepository extends BaseRepository<IInventoryDeductionRunDocument> {
  constructor(
    model: Model<IInventoryDeductionRunDocument> = InventoryDeductionRunModel
  ) {
    super(model);
  }
}
