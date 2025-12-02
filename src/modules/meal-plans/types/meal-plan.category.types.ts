export enum MealPlanStatusEnum {
  Active = "active",
  Inactive = "inactive",
}
export type MealPlanStatus =
  | MealPlanStatusEnum.Active
  | MealPlanStatusEnum.Inactive;

export interface ThumbnailImage {
  url: string;
  originalName?: string;
  mimeType?: string;
  sizeInKb?: number;
}

export interface PricePerBundle {
  days: number;
  price: number;
}

export interface MealPlanOption {
  label: string;
  calories: number;
  mealsPerDay: number;
  pricesPerBundle: PricePerBundle[];
}

export interface MealPlanCategory extends Document {
  mealPlanName: string;
  status: MealPlanStatus;
  description?: string;
  thumbnailImages: ThumbnailImage[];
  dayBundles: number[];
  options: MealPlanOption[];
  createdAt: Date;
  updatedAt: Date;
}

//Stores
