import mongoose, {
  ClientSession,
  FilterQuery,
  Model,
  QueryOptions,
  SortOrder,
  UpdateQuery,
} from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import UserModel from "../models/user.model";
import {
  IAddressDocument,
  IDeliveryAreaDocument,
  IUserDocument,
} from "../types/user.types";

export default class UserRepository extends BaseRepository<IUserDocument> {
  constructor(model: Model<IUserDocument> = UserModel) {
    super(model);
  }

  createUser = async (
    data: Partial<IUserDocument>,
    session?: ClientSession
  ) => {
    return this.create(data, session);
  };

  checkIfUserExist = async (email: string) => {
    return this.model.exists({ email });
  };
}
