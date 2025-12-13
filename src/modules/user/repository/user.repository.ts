import mongoose, { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import UserModel from "../models/user.model";
import { IUserDocument } from "../types/user.types";

export default class UserRepository extends BaseRepository<IUserDocument> {
  constructor(model: Model<IUserDocument> = UserModel) {
    super(model);
  }

  async createUser(data: Partial<IUserDocument>, session?: ClientSession) {
    return this.create(data, session);
  }

  async checkIfUserExist(email: string) {
    return this.model.exists({ email });
  }
  
}
