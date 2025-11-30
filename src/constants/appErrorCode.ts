const enum AppErrorCode {
  InvalidAccessToken = "AUTH_INVALID_ACCESS_TOKEN",
  InvalidRefreshToken = "AUTH_INVALID_REFRESH_TOKEN",
  ExpiredToken = "AUTH_EXPIRED_TOKEN",
  InvalidCredentials = "AUTH_INVALID_CREDENTIALS",
  InvalidEmailPassword = "AUTH_INVALID_EMAIL_PASSWORD",
  MissingAccessToken = "MISSING_ACCESS_TOKEN",
  MissingRefreshToken = "MISSING_REFRESH_TOKEN",

  INVALIDVERIFICATIONCODE = "INVALID_EXPIRED_VERIFICATION_CODE",
  FAILEDEMAILVERIFICATION = "EMAIL_VERIFICATION_FAILED",
  AccountNotVerified = "AUTH_ACCOUNT_NOT_VERIFIED",

  FAILEDRESETPASSWORD = "RESET_PASSWORD_FAILED",

  UserAlreadyExists = "USER_ALREADY_EXISTS",
  UserNotFound = "USER_NOT_FOUND",
  EmailAlreadyInUse = "USER_EMAIL_ALREADY_IN_USE",
  InvalidUserRole = "USER_INVALID_ROLE",

  ForbiddenResource = "INSUFFICIENT_PERMISSION",

  //Meal Plans
  MealPlanNameExist = "MEAL_PLAN_NAME_EXIST",
  MealPlanDoesNotExist = "MEAL_PLAN_NOT_FOUND"
}

export default AppErrorCode;
