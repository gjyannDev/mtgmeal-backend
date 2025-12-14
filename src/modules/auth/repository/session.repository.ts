import { ClientSession, Model } from "mongoose";
import BaseRepository from "../../../shared/BaseRepository";
import SessionModel from "../models/session.model";
import { ISessionDocument } from "../types/auth.types";

export default class SessionRepository extends BaseRepository<ISessionDocument> {
  constructor(model: Model<ISessionDocument> = SessionModel) {
    super(model);
  }

  async createSession(
    data: Partial<ISessionDocument>,
    session?: ClientSession
  ) {
    return this.create(data);
  }
}
