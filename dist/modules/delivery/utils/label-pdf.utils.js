"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLabelsPdf = void 0;
const puppeteer_1 = __importDefault(require("puppeteer"));
const pdf_lib_1 = require("pdf-lib");
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const pdf_styles_utils_1 = require("../../../modules/delivery/utils/pdf.styles.utils");
const LABELS_PER_PAGE = 2;
/**
 * Maximum labels rendered in a single Puppeteer page.
 * ~50 pages per chunk keeps Chromium memory usage safe.
 */
const LABELS_PER_CHUNK = 150;
/**
 * Generates a PDF buffer containing delivery labels using Puppeteer.
 * Layout: Letter size (8.5 x 11 in), 3 labels per page.
 *
 * For large datasets (> LABELS_PER_CHUNK), labels are rendered in
 * chunks on separate Puppeteer pages and merged via pdf-lib to
 * avoid Chromium memory issues.
 */
const generateLabelsPdf = async (labels) => {
    const logoBase64 = loadLogoAsBase64();
    const browser = await puppeteer_1.default.launch({
        headless: true,
        args: [
            "--no-sandbox",
            "--disable-setuid-sandbox",
            "--disable-dev-shm-usage",
        ],
    });
    try {
        // Small set — render directly, skip merge overhead
        if (labels.length <= LABELS_PER_CHUNK) {
            return await renderChunk(browser, labels, logoBase64);
        }
        // Large set — render in chunks, then merge
        const chunkBuffers = [];
        for (let i = 0; i < labels.length; i += LABELS_PER_CHUNK) {
            const chunk = labels.slice(i, i + LABELS_PER_CHUNK);
            const chunkPdf = await renderChunk(browser, chunk, logoBase64);
            chunkBuffers.push(chunkPdf);
        }
        return await mergePdfBuffers(chunkBuffers);
    }
    finally {
        await browser.close();
    }
};
exports.generateLabelsPdf = generateLabelsPdf;
/**
 * Renders a chunk of labels into a single PDF buffer
 * using a shared browser instance.
 */
const renderChunk = async (browser, labels, logoBase64) => {
    const html = buildHtml(labels, logoBase64);
    const page = await browser.newPage();
    try {
        await page.setContent(html, { waitUntil: "networkidle0" });
        const pdfBuffer = await page.pdf({
            format: "Letter",
            printBackground: true,
            margin: { top: "0in", right: "0in", bottom: "0in", left: "0in" },
        });
        return Buffer.from(pdfBuffer);
    }
    finally {
        await page.close();
    }
};
/**
 * Merges multiple PDF buffers into a single PDF using pdf-lib.
 */
const mergePdfBuffers = async (buffers) => {
    const mergedDoc = await pdf_lib_1.PDFDocument.create();
    for (const buffer of buffers) {
        const doc = await pdf_lib_1.PDFDocument.load(buffer);
        const pages = await mergedDoc.copyPages(doc, doc.getPageIndices());
        pages.forEach((p) => mergedDoc.addPage(p));
    }
    const mergedBytes = await mergedDoc.save();
    return Buffer.from(mergedBytes);
};
/* ------------------------------------------------------------------ */
/*  HTML / CSS builder                                                 */
/* ------------------------------------------------------------------ */
const buildHtml = (labels, logoBase64) => {
    // Split labels into pages of LABELS_PER_PAGE
    const pages = [];
    for (let i = 0; i < labels.length; i += LABELS_PER_PAGE) {
        pages.push(labels.slice(i, i + LABELS_PER_PAGE));
    }
    const pagesHtml = pages
        .map((pageLabels, pageIndex) => `
      <div class="page${pageIndex > 0 ? " page-break" : ""}">
        ${pageLabels.map((label) => buildLabelHtml(label, logoBase64)).join("")}
      </div>`)
        .join("");
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>
        ${(0, pdf_styles_utils_1.getStyles)()}
      </style>
      </head>
      <body>
        ${pagesHtml}
      </body>
    </html>`;
};
const buildLabelHtml = (label, logoBase64) => {
    const addressParts = [
        label.deliveryAddress.line1,
        label.deliveryAddress.line2,
        [
            label.deliveryAddress.city,
            label.deliveryAddress.state,
            label.deliveryAddress.postalCode,
        ]
            .filter(Boolean)
            .join(", "),
    ].filter(Boolean);
    console.log(label);
    const formattedDate = formatDate(label.deliveryDate);
    // Compute totals from meals
    const totals = label.meals.reduce((acc, meal) => {
        acc.calories += meal.nutritional?.calories ?? 0;
        acc.protein += meal.nutritional?.protein ?? 0;
        acc.carbs += meal.nutritional?.carbs ?? 0;
        acc.fats += meal.nutritional?.fats ?? 0;
        return acc;
    }, { calories: 0, protein: 0, carbs: 0, fats: 0 });
    const mealsRows = label.meals
        .map((meal) => `
      <div class="meal-row">
        <span class="meal-name">${escapeHtml(meal.mealName)}</span>
        ${meal.nutritional
        ? `<span class="meal-macros">
                <b>${meal.nutritional.calories}</b> kcal&nbsp;&nbsp;
                <b>${meal.nutritional.protein}g</b> pro&nbsp;&nbsp;
                <b>${meal.nutritional.carbs}g</b> carbs&nbsp;&nbsp;
                <b>${meal.nutritional.fats}g</b> fat
              </span>`
        : ""}
      </div>`)
        .join("");
    return `
    <div class="label">

      <!-- ===== TOP HEADER STRIP ===== -->
      <div class="label-header">
        <div class="logo-area">
          ${logoBase64
        ? `<img class="logo-img" src="${logoBase64}" alt="Logo" />`
        : `<div class="logo-placeholder">LOGO</div>`}
        </div>

        <div class="meal-plan-title">${escapeHtml(label.mealPlanName ?? "")}</div>

        <div class="header-badge-area">
          ${label.routeSequence != null ? `<div class="route-badge-large">#${label.routeSequence}</div>` : ""}
          ${label.totalBags > 1 ? `<div class="bag-count">${label.bagNumber} / ${label.totalBags}</div>` : ""}
        </div>
      </div>

      <!-- ===== CUSTOMER SECTION ===== -->
      <div class="label-customer">
        <div class="customer-left">
          <div class="customer-name">${escapeHtml(label.customerName.toUpperCase())}</div>
          ${addressParts.map((line) => `<div class="address-line">${escapeHtml(line ?? "")}</div>`).join("")}
          ${label.specialInstructions
        ? `<div class="customer-notes-label">Customer Notes</div>
                 <div class="customer-notes-text">${escapeHtml(label.specialInstructions)}</div>`
        : ""}
        </div>

        <div class="customer-right">
          <div class="delivery-date-text">${escapeHtml(formattedDate)}</div>
          <div class="delivery-window-badge">${escapeHtml(label.deliveryWindow)}</div>
          ${label.qrCodeDataUrl ? `<img class="qr-img" src="${label.qrCodeDataUrl}" alt="QR" />` : ""}
        </div>
      </div>

      <!-- ===== MEALS + TOTALS SECTION ===== -->
      <div class="label-meals">
        <div class="meals-list">
          ${mealsRows}
        </div>

        <div class="totals-panel">
          <div class="total-item">
            <span class="total-value">${totals.calories.toLocaleString()} kcal</span>
            <span class="total-label">Calories</span>
          </div>
          <div class="total-item">
            <span class="total-value">${totals.protein} g</span>
            <span class="total-label">Protein</span>
          </div>
          <div class="total-item">
            <span class="total-value">${totals.carbs} g</span>
            <span class="total-label">Carbs</span>
          </div>
          <div class="total-item">
            <span class="total-value">${totals.fats} g</span>
            <span class="total-label">Fats</span>
          </div>
        </div>
      </div>

      <!-- ===== FOOTER ===== -->
      <div class="label-footer">
        <span class="allergy-warning">
          <b>Food Allergy Warning:</b> peanuts, soy, milk, eggs, wheat or fish.
        </span>
        <span class="footer-brand">MTG Meal Plan | mtgmealplan.com</span>
      </div>

    </div>`;
};
/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
const loadLogoAsBase64 = () => {
    try {
        const imagePath = node_path_1.default.join(__dirname, "../../../assets", "mtgmeal-logo.png");
        if (node_fs_1.default.existsSync(imagePath)) {
            const data = node_fs_1.default.readFileSync(imagePath);
            return `data:image/png;base64,${data.toString("base64")}`;
        }
    }
    catch {
        // ignore – label will render without logo
    }
    return null;
};
const escapeHtml = (str) => str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
const formatDate = (dateStr) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};
