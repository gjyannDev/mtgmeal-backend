import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import CancellationRequest from "../models/cancellation-request.model";
import { ICancellationRequestDocument } from "../types/cancellation-request.types";

export default class CancellationRequestRepository extends BaseRepository<ICancellationRequestDocument> {
  constructor(
    model: Model<ICancellationRequestDocument> = CancellationRequest,
  ) {
    super(model);
  }
}
