"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.StockAlertCategoryEnum = exports.ItemCategoryEnum = exports.ItemPackagingEnum = exports.UnitEnum = void 0;
var UnitEnum;
(function (UnitEnum) {
    UnitEnum["Kilogram"] = "kg";
    UnitEnum["Gram"] = "g";
    UnitEnum["Piece"] = "pc";
    UnitEnum["Liter"] = "L";
    UnitEnum["Milliliter"] = "ml";
})(UnitEnum || (exports.UnitEnum = UnitEnum = {}));
var ItemPackagingEnum;
(function (ItemPackagingEnum) {
    ItemPackagingEnum["Sack"] = "sack";
    ItemPackagingEnum["Box"] = "box";
    ItemPackagingEnum["Tray"] = "tray";
    ItemPackagingEnum["Pack"] = "pack";
    ItemPackagingEnum["Bottle"] = "bottle";
    ItemPackagingEnum["Can"] = "can";
})(ItemPackagingEnum || (exports.ItemPackagingEnum = ItemPackagingEnum = {}));
var ItemCategoryEnum;
(function (ItemCategoryEnum) {
    ItemCategoryEnum["Meat"] = "meat";
    ItemCategoryEnum["Vegetables"] = "vegetables";
    ItemCategoryEnum["Fruits"] = "fruits";
    ItemCategoryEnum["Dairy"] = "dairy";
    ItemCategoryEnum["DryGoods"] = "dry_goods";
    ItemCategoryEnum["Spices"] = "spices";
    ItemCategoryEnum["Beverages"] = "beverages";
    ItemCategoryEnum["Condiments"] = "condiments";
    ItemCategoryEnum["FrozenGoods"] = "frozen_goods";
    ItemCategoryEnum["Packaging"] = "packaging";
})(ItemCategoryEnum || (exports.ItemCategoryEnum = ItemCategoryEnum = {}));
var StockAlertCategoryEnum;
(function (StockAlertCategoryEnum) {
    StockAlertCategoryEnum["OutOfStock"] = "outOfStock";
    StockAlertCategoryEnum["Critical"] = "critical";
    StockAlertCategoryEnum["LowsStock"] = "lowStock";
    StockAlertCategoryEnum["ReorderNeeded"] = "reorderNeeded";
})(StockAlertCategoryEnum || (exports.StockAlertCategoryEnum = StockAlertCategoryEnum = {}));
