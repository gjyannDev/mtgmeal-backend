"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateAllergyReportPdf = generateAllergyReportPdf;
const puppeteer_1 = __importDefault(require("puppeteer"));
const allergy_report_pdf_styles_1 = require("./allergy-report-pdf.styles");
/**
 * Generates a printable PDF buffer for the Daily Allergy Exclusion Sheet.
 * Uses Puppeteer to render HTML → PDF (Letter size).
 */
async function generateAllergyReportPdf(entries, kitchenDate) {
    const html = buildAllergyReportHtml(entries, kitchenDate);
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
            format: "Letter",
            printBackground: true,
            margin: { top: "0in", right: "0in", bottom: "0in", left: "0in" },
        });
        await page.close();
        return Buffer.from(pdfBuffer);
    }
    finally {
        await browser.close();
    }
}
/* ------------------------------------------------------------------ */
/*  HTML builder                                                       */
/* ------------------------------------------------------------------ */
function buildAllergyReportHtml(entries, kitchenDate) {
    const generatedAt = new Date().toLocaleString("en-US", {
        timeZone: "Asia/Manila",
        dateStyle: "medium",
        timeStyle: "short",
    });
    const bodyContent = entries.length === 0 ? buildEmptyState() : buildReportBody(entries);
    return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8" />
      <style>${(0, allergy_report_pdf_styles_1.getAllergyReportStyles)()}</style>
    </head>
    <body>
      <div class="page">
        <div class="report-header">
          <div class="report-title">Daily Allergy Exclusion Sheet</div>
          <div class="report-subtitle">
            Kitchen Date: ${escapeHtml(kitchenDate)} &mdash; Generated: ${generatedAt}
          </div>
        </div>
        ${bodyContent}
        <div class="page-footer">
          Daily Allergy Exclusion Sheet &mdash; ${escapeHtml(kitchenDate)} &mdash; Print & keep at packing station
        </div>
      </div>
    </body>
    </html>
  `;
}
function buildEmptyState() {
    return `
    <div class="empty-state">
      &#10004; No allergy conflicts detected for this day.<br/>
      All orders can be packed without allergen exclusions.
    </div>
  `;
}
function buildReportBody(entries) {
    // Group entries by delivery window
    const windowGroups = new Map();
    for (const entry of entries) {
        const window = entry.deliveryWindow || "Unassigned";
        if (!windowGroups.has(window)) {
            windowGroups.set(window, []);
        }
        windowGroups.get(window).push(entry);
    }
    // Sort windows: AM first, then PM, then any others
    const sortedWindows = [...windowGroups.keys()].sort((a, b) => {
        if (a === "AM")
            return -1;
        if (b === "AM")
            return 1;
        if (a === "PM")
            return -1;
        if (b === "PM")
            return 1;
        return a.localeCompare(b);
    });
    return sortedWindows
        .map((window) => {
        const groupEntries = windowGroups.get(window);
        // Sort within group by delivery area, then customer name
        groupEntries.sort((a, b) => {
            const areaCompare = (a.deliveryArea || "").localeCompare(b.deliveryArea || "");
            if (areaCompare !== 0)
                return areaCompare;
            return a.customerName.localeCompare(b.customerName);
        });
        const cards = groupEntries
            .map((entry) => buildCustomerCard(entry))
            .join("");
        return `
        <div class="window-group">
          <div class="window-header">${escapeHtml(window)} Delivery Window</div>
          ${cards}
        </div>
      `;
    })
        .join("");
}
function buildCustomerCard(entry) {
    const mealsHtml = entry.meals
        .map((meal) => `
      <div class="meal-section">
        <div class="meal-name-row">
          <span class="slot-label">${escapeHtml(meal.slot)}</span>
          ${escapeHtml(meal.mealName)}
        </div>
        <div class="exclusion-label">&#9888; Exclude:</div>
        <ul class="exclusion-list">
          ${meal.allergenConflicts
        .map((allergen) => `
            <li class="exclusion-item">
              <span class="checkbox"></span>
              <span>${escapeHtml(allergen)}</span>
            </li>
          `)
        .join("")}
        </ul>
      </div>
    `)
        .join("");
    const notesHtml = buildNotesSection(entry);
    return `
    <div class="customer-card">
      <div class="customer-header">
        <span class="customer-name">${escapeHtml(entry.customerName)}</span>
        <span class="customer-meta">
          ${escapeHtml(entry.mealPlanName)}
          ${entry.deliveryArea ? ` &bull; ${escapeHtml(entry.deliveryArea)}` : ""}
        </span>
      </div>
      <div class="customer-body">
        ${mealsHtml}
        ${notesHtml}
      </div>
    </div>
  `;
}
function buildNotesSection(entry) {
    const parts = [];
    if (entry.exclusionNotes) {
        parts.push(`<span class="notes-label">Exclusion Notes: </span><span class="notes-text">${escapeHtml(entry.exclusionNotes)}</span>`);
    }
    if (entry.customerNotes) {
        parts.push(`<span class="notes-label">Customer Notes: </span><span class="notes-text">${escapeHtml(entry.customerNotes)}</span>`);
    }
    if (!parts.length)
        return "";
    return `
    <div class="notes-section">
      ${parts.join("<br/>")}
    </div>
  `;
}
/* ------------------------------------------------------------------ */
/*  Helpers                                                            */
/* ------------------------------------------------------------------ */
function escapeHtml(str) {
    return str
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
}
