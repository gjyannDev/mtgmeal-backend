"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateStockStatusReportPdf = void 0;
const puppeteer_1 = __importDefault(require("puppeteer"));
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const stock_status_report_pdf_styles_1 = require("./stock-status-report-pdf.styles");
const CATEGORY_LABELS = {
    meat: "Meat",
    vegetables: "Vegetables",
    fruits: "Fruits",
    dairy: "Dairy",
    dry_goods: "Dry Goods",
    spices: "Spices",
    beverages: "Beverages",
    condiments: "Condiments",
    frozen_goods: "Frozen Goods",
    packaging: "Packaging",
};
const PRIORITY_LABELS = {
    critical: "Critical",
    high: "High",
    medium: "Medium",
    low: "Low",
    good: "Good",
};
const generateStockStatusReportPdf = async (data) => {
    const logoBase64 = loadLogoAsBase64();
    const html = buildReportHtml(data, logoBase64);
    const browser = await puppeteer_1.default.launch({
        headless: true,
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
        ],
    });
    try {
        const page = await browser.newPage();
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdfBuffer = await page.pdf({
            width: "11.69in",
            height: "8.27in",
            printBackground: true,
            margin: { top: "0in", right: "0in", bottom: "0in", left: "0in" },
        });
        await page.close();
        return Buffer.from(pdfBuffer);
    }
    finally {
        await browser.close();
    }
};
exports.generateStockStatusReportPdf = generateStockStatusReportPdf;
const buildReportHtml = (data, logoBase64) => {
    const { summary, items, flaggedItems, reportNumber, generatedAt } = data;
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>${(0, stock_status_report_pdf_styles_1.getStockStatusReportStyles)()}</style>
    </head>
    <body>
      <div class="page">
        ${buildHeader(reportNumber, generatedAt, logoBase64)}
        ${buildSummaryCards(summary)}
        ${buildFullInventoryTable(items)}
        ${flaggedItems.length > 0 ? buildFlaggedItemsTable(flaggedItems) : ""}
        ${buildFooter(reportNumber, generatedAt)}
      </div>
    </body>
    </html>`;
};
const buildHeader = (reportNumber, generatedAt, logoBase64) => `
  <div class="report-header">
    <div class="left">
      ${logoBase64 ? `<img class="logo" src="${logoBase64}" alt="Logo" />` : ""}
      <div class="title-block">
        <h1>Stock Status Report</h1>
        <p>MTG Meal Plan</p>
      </div>
    </div>
    <div class="right">
      <div class="ref">${escapeHtml(reportNumber)}</div>
      <div>${escapeHtml(generatedAt)}</div>
    </div>
  </div>`;
const buildSummaryCards = (summary) => `
  <div class="summary-row">
    <div class="summary-card">
      <div class="label">Total Items</div>
      <div class="value">${summary.totalItems}</div>
    </div>
    <div class="summary-card">
      <div class="label">Critical</div>
      <div class="value">${summary.criticalCount}</div>
    </div>
    <div class="summary-card">
      <div class="label">High</div>
      <div class="value">${summary.highCount}</div>
    </div>
    <div class="summary-card">
      <div class="label">Medium</div>
      <div class="value">${summary.mediumCount}</div>
    </div>
    <div class="summary-card">
      <div class="label">Low</div>
      <div class="value">${summary.lowCount}</div>
    </div>
    <div class="summary-card">
      <div class="label">Good</div>
      <div class="value">${summary.goodCount}</div>
    </div>
    <div class="summary-card">
      <div class="label">Total Stock Value</div>
      <div class="value">${formatPeso(summary.totalStockValue)}</div>
    </div>
    <div class="summary-card">
      <div class="label">Buy List Generated</div>
      <div class="value">${summary.buyListGenerated ? "Yes" : "No"}</div>
    </div>
  </div>`;
const buildFullInventoryTable = (items) => {
    const rows = items
        .map((item, idx) => `
      <tr>
        <td>${escapeHtml(item.sku)}</td>
        <td>${escapeHtml(item.itemName)}</td>
        <td>${CATEGORY_LABELS[item.itemCategory ?? ""] ?? item.itemCategory ?? "—"}</td>
        <td class="text-right">${formatNumber(item.currentStock)}</td>
        <td class="text-center">${escapeHtml(item.unit)}</td>
        <td class="text-right">${formatNumber(item.reorderLevel)}</td>
        <td class="text-right">${item.twoWeekDemand > 0 ? formatNumber(item.twoWeekDemand) : "—"}</td>
        <td class="text-right">${item.daysUntilStockout < 999 ? item.daysUntilStockout : "—"}</td>
        <td class="text-right">${formatPeso(item.unitCost)}</td>
        <td class="text-right">${formatPeso(item.totalValue)}</td>
        <td class="${isExpiringSoon(item.expirationDate) ? "expiry-warning" : ""}">${formatDate(item.expirationDate)}</td>
        <td class="text-bold">${PRIORITY_LABELS[item.priority] ?? item.priority}</td>
      </tr>`)
        .join("");
    return `
    <div class="section-title">Full Inventory</div>
    <table>
      <thead>
        <tr>
          <th>SKU</th>
          <th>Item Name</th>
          <th>Category</th>
          <th class="text-right">Qty on Hand</th>
          <th class="text-center">UOM</th>
          <th class="text-right">Reorder Lvl</th>
          <th class="text-right">2-Wk Demand</th>
          <th class="text-right">Days Left</th>
          <th class="text-right">Unit Cost</th>
          <th class="text-right">Total Value</th>
          <th>Expiry Date</th>
          <th>Status</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>`;
};
const buildFlaggedItemsTable = (items) => {
    const rows = items
        .map((item) => `
      <tr>
        <td>${escapeHtml(item.itemName)}</td>
        <td class="text-bold">${PRIORITY_LABELS[item.priority] ?? item.priority}</td>
        <td class="text-right">${formatNumber(item.currentStock)}</td>
        <td class="text-right">${formatNumber(item.reorderLevel)}</td>
        <td class="text-right">${formatPeso(item.unitCost)}</td>
        <td class="text-right">${formatPeso(item.totalValue)}</td>
      </tr>`)
        .join("");
    return `
    <div class="section-title">Flagged Items (Critical / High / Medium)</div>
    <table>
      <thead>
        <tr>
          <th>Item Name</th>
          <th>Status</th>
          <th class="text-right">Qty on Hand</th>
          <th class="text-right">Reorder Level</th>
          <th class="text-right">Unit Cost</th>
          <th class="text-right">Stock Value</th>
        </tr>
      </thead>
      <tbody>
        ${rows}
      </tbody>
    </table>
    <div class="flagged-note">→ Generate a Buy List to proceed with restocking.</div>`;
};
const buildFooter = (reportNumber, generatedAt) => `
  <div class="report-footer">
    <span>${escapeHtml(reportNumber)}</span>
    <span>${escapeHtml(generatedAt)}</span>
    <span>MTG Meal Plan System</span>
  </div>`;
// ── Helpers ─────────────────────────────────────────
const loadLogoAsBase64 = () => {
    try {
        const imagePath = node_path_1.default.join(__dirname, "../../../assets", "mtgmeal-logo.png");
        if (node_fs_1.default.existsSync(imagePath)) {
            const data = node_fs_1.default.readFileSync(imagePath);
            return `data:image/png;base64,${data.toString("base64")}`;
        }
    }
    catch {
        // ignore – report will render without logo
    }
    return null;
};
const escapeHtml = (str) => str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const formatPeso = (amount) => `PHP ${new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
}).format(amount)}`;
const formatNumber = (num) => new Intl.NumberFormat("en-PH", {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
}).format(num);
const formatDate = (date) => {
    if (!date)
        return "—";
    return new Date(date).toLocaleDateString("en-PH", {
        year: "numeric",
        month: "short",
        day: "numeric",
    });
};
const isExpiringSoon = (date) => {
    if (!date)
        return false;
    const now = new Date();
    const expiry = new Date(date);
    const diffMs = expiry.getTime() - now.getTime();
    const diffDays = diffMs / (1000 * 60 * 60 * 24);
    return diffDays >= 0 && diffDays <= 7;
};
