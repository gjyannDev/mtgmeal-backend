import BaseRepository from "@/shared/BaseRepository";
import DeliveryLabel from "../models/delivery-label.model";
import { IDeliveryLabelDocument } from "../types/delivery-label.types";

export default class DeliveryLabelRepository extends BaseRepository<IDeliveryLabelDocument> {
  constructor() {
    super(DeliveryLabel);
  }
}
