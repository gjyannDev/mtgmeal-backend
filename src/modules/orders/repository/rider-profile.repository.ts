import { Model } from "mongoose";
import BaseRepository from "@/shared/BaseRepository";
import RiderProfile from "../models/rider-profile.model";
import { IRiderProfileDocument } from "../types/delivery-task.types";

export default class RiderProfileRepository extends BaseRepository<IRiderProfileDocument> {
  constructor(model: Model<IRiderProfileDocument> = RiderProfile) {
    super(model);
  }

  /**
   * Get riders available for a specific delivery area and window
   */
  async getAvailableRiders({
    deliveryArea,
    deliveryWindow,
    isActive = true,
  }: {
    deliveryArea?: string;
    deliveryWindow?: string;
    isActive?: boolean;
  }) {
    const filter: Record<string, unknown> = { isActive };

    if (deliveryArea) {
      filter.deliveryAreas = { $in: [deliveryArea] };
    }

    if (deliveryWindow) {
      filter.availableWindows = { $in: [deliveryWindow] };
    }

    return this.model
      .find(filter)
      .populate("userId", "email")
      .lean();
  }

  /**
   * Get rider profile with user details
   */
  async getRiderProfileWithUser(userId: string) {
    return this.model
      .findOne({ userId })
      .populate("userId", "email role")
      .lean();
  }

  /**
   * Check if rider can handle delivery in a specific area and window
   */
  async canRiderHandleDelivery({
    riderId,
    deliveryArea,
    deliveryWindow,
  }: {
    riderId: string;
    deliveryArea: string;
    deliveryWindow: string;
  }): Promise<boolean> {
    const rider = await this.model.findOne({
      userId: riderId,
      isActive: true,
      deliveryAreas: { $in: [deliveryArea] },
      availableWindows: { $in: [deliveryWindow] },
    });

    return !!rider;
  }
}
