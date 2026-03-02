import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import PendingSignupModel from "../models/pending-signup.model";
import { IPendingSignupDocument } from "../types/auth.types";

export default class PendingSignupRepository extends BaseRepository<IPendingSignupDocument> {
  constructor(model: Model<IPendingSignupDocument> = PendingSignupModel) {
    super(model);
  }

  async createPendingSignup(
    data: Partial<IPendingSignupDocument>,
    session?: ClientSession,
  ) {
    return this.create(data, session);
  }
}
