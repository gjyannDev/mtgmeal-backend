import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import VerificationCodeModel from "../models/verification.model";
import { IVerificationCodeDocument } from "../types/auth.types";

export default class VerificaionCodeRepository extends BaseRepository<IVerificationCodeDocument> {
  constructor(model: Model<IVerificationCodeDocument> = VerificationCodeModel) {
    super(model);
  }
}
