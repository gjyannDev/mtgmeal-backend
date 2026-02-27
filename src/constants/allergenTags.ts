export const ALLERGEN_TAGS = [
  "eggs",
  "soy",
  "milk",
  "wheat",
  "nuts",
  "shellfish",
  "fish",
  "sesame",
  "chicken",
  "pork",
] as const;

export const DIETARY_FLAGS = [
  "halal",
  "vegetarian",
  "vegan",
  "pescatarian",
  "keto",
  "gluten-free",
] as const;

export type DietaryFlag = (typeof DIETARY_FLAGS)[number];
export type AllergenTag = (typeof ALLERGEN_TAGS)[number];
