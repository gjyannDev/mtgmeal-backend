import { Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import UserModel from "../models/user.model";
import { IUserDocument } from "../types/user.types";

export default class UserRepository extends BaseRepository<IUserDocument> {
  constructor(model: Model<IUserDocument> = UserModel) {
    super(model);
  }


}
