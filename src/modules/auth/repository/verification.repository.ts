import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import VerificationCodeModel from "../models/verification.model";
import { IVerificationCodeDocument } from "../types/auth.types";

export default class VerificationCodeRepository extends BaseRepository<IVerificationCodeDocument> {
  constructor(model: Model<IVerificationCodeDocument> = VerificationCodeModel) {
    super(model);
  }

  async createVerificationCode(
    data: Partial<IVerificationCodeDocument>,
    session?: ClientSession
  ) {
    return this.create(data, session);
  }
}
