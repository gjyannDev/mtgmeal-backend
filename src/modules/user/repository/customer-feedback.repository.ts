import BaseRepository from "@/shared/BaseRepository";
import CustomerFeedbackModel from "../models/customer-feedback.model";
import { ICustomerFeedbackDocument } from "../types/customer-feedback.types";

class CustomerFeedbackRepository extends BaseRepository<ICustomerFeedbackDocument> {
  constructor() {
    super(CustomerFeedbackModel);
  }
}

export default CustomerFeedbackRepository;
