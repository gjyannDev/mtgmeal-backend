"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.generateLabelsPdf = void 0;
const pdfkit_1 = __importDefault(require("pdfkit"));
const node_path_1 = __importDefault(require("node:path"));
const node_fs_1 = __importDefault(require("node:fs"));
const POINTS_PER_INCH = 72;
const PAGE_WIDTH = 8.5 * POINTS_PER_INCH;
const PAGE_HEIGHT = 11 * POINTS_PER_INCH;
const LABEL_WIDTH = 8 * POINTS_PER_INCH;
const LABEL_HEIGHT = 4 * POINTS_PER_INCH;
const MARGIN = 0.25 * POINTS_PER_INCH;
const LABELS_PER_PAGE = 3;
const generateLabelsPdf = async (labels) => {
    return new Promise((resolve, reject) => {
        try {
            const doc = new pdfkit_1.default({
                size: "LETTER",
                margin: 0,
                autoFirstPage: false,
            });
            const chunks = [];
            doc.on("data", (chunk) => chunks.push(chunk));
            doc.on("end", () => resolve(Buffer.concat(chunks)));
            doc.on("error", reject);
            for (let i = 0; i < labels.length; i++) {
                const labelIndex = i % LABELS_PER_PAGE;
                if (labelIndex === 0) {
                    doc.addPage();
                }
                const label = labels[i];
                const xOffset = (PAGE_WIDTH - LABEL_WIDTH) / 2;
                const yOffset = labelIndex * LABEL_HEIGHT + MARGIN;
                drawLabel(doc, label, xOffset, yOffset);
            }
            doc.end();
        }
        catch (error) {
            reject(error);
        }
    });
};
exports.generateLabelsPdf = generateLabelsPdf;
const drawLabel = (doc, label, x, y) => {
    const innerWidth = LABEL_WIDTH - MARGIN * 2;
    const innerX = x + MARGIN;
    const innerY = y + MARGIN;
    const imagePath = node_path_1.default.join(__dirname, "../../../assets", "mtgmeal-logo.png");
    doc
        .rect(x, y, LABEL_WIDTH, LABEL_HEIGHT - MARGIN)
        .lineWidth(1)
        .stroke("#cccccc");
    doc
        .rect(x + 2, y + 2, LABEL_WIDTH - 4, LABEL_HEIGHT - MARGIN - 4)
        .dash(3, { space: 3 })
        .stroke("#eeeeee");
    doc.undash();
    const qrSize = 80;
    const qrX = innerX;
    const qrY = innerY;
    try {
        if (node_fs_1.default.existsSync(imagePath)) {
            doc.image(imagePath, qrX, qrY, {
                width: qrSize + 50,
                height: qrSize - 20,
            });
        }
        else {
            doc.rect(qrX, qrY, qrSize, qrSize).lineWidth(1).stroke("#cccccc");
            doc
                .font("Helvetica")
                .fontSize(10)
                .fillColor("#999999")
                .text("LOGO", qrX + 8, qrY + qrSize / 2 - 5);
        }
    }
    catch (err) {
        try {
            doc.rect(qrX, qrY, qrSize, qrSize).lineWidth(1).stroke("#cccccc");
            doc
                .font("Helvetica")
                .fontSize(10)
                .fillColor("#999999")
                .text("LOGO", qrX + 8, qrY + qrSize / 2 - 5);
        }
        catch { }
    }
    const textX = qrX + qrSize + 30;
    const textWidth = innerWidth - qrSize - 35;
    // Route sequence badge (if available)
    if (label.routeSequence != null) {
        const sequenceText = `#${label.routeSequence}`;
        const badgeWidth = 40;
        const badgeHeight = 24;
        const badgeX = innerX + innerWidth - badgeWidth - 5;
        const badgeY = qrY;
        // Draw badge background
        doc.roundedRect(badgeX, badgeY, badgeWidth, badgeHeight, 4).fill("#2563eb");
        // Draw badge text
        doc
            .font("Helvetica-Bold")
            .fontSize(14)
            .fillColor("#ffffff")
            .text(sequenceText, badgeX, badgeY + 5, {
            width: badgeWidth,
            align: "center",
        });
    }
    doc
        .font("Helvetica-Bold")
        .fontSize(14)
        .fillColor("#000000")
        .text(label.deliveryWindow, textX, qrY + 5, {
        width: label.routeSequence != null ? textWidth - 50 : textWidth,
        align: "right",
    });
    doc
        .font("Helvetica")
        .fontSize(11)
        .fillColor("#444444")
        .text(formatDate(label.deliveryDate), textX, qrY + 25, {
        width: textWidth,
        align: "right",
    });
    doc
        .font("Helvetica")
        .fontSize(10)
        .fillColor("#666666")
        .text(label.deliveryArea.toUpperCase(), textX, qrY + 45, {
        width: textWidth,
        align: "right",
    });
    if (label.qrCodeDataUrl) {
        const base64Data = label.qrCodeDataUrl.replace(/^data:image\/png;base64,/, "");
        const qrBuffer = Buffer.from(base64Data, "base64");
        const desiredQrTop = qrY + 80;
        const maxQrTop = y + LABEL_HEIGHT - MARGIN - qrSize - 10;
        const qrPosY = Math.min(desiredQrTop, maxQrTop);
        const qrPosX = innerX + innerWidth - qrSize - 5;
        try {
            doc.image(qrBuffer, qrPosX, qrPosY, { width: qrSize, height: qrSize });
        }
        catch (err) {
            // ignore image errors
        }
    }
    const customerSectionY = qrY + qrSize - 10;
    doc
        .font("Helvetica-Bold")
        .fontSize(16)
        .fillColor("#000000")
        .text(label.customerName.toUpperCase(), innerX, customerSectionY, {
        width: innerWidth,
    });
    doc
        .font("Helvetica")
        .fontSize(16)
        .fillColor("#000000")
        .text(label?.mealPlanName ?? "", innerX, customerSectionY + 20, {
        width: innerWidth,
    });
    const addressY = customerSectionY + 50;
    doc
        .font("Helvetica-Bold")
        .fontSize(10)
        .fillColor("#888888")
        .text("DELIVERY ADDRESS", innerX, addressY, { width: innerWidth });
    doc
        .font("Helvetica-Bold")
        .fontSize(12)
        .fillColor("#000000")
        .text(label.deliveryAddress.line1, innerX, addressY + 15, {
        width: innerWidth,
    });
    let currentY = addressY + 30;
    if (label.deliveryAddress.line2) {
        doc.text(label.deliveryAddress.line2, innerX, currentY, {
            width: innerWidth,
        });
        currentY += 15;
    }
    const cityStateZip = [
        label.deliveryAddress.city,
        label.deliveryAddress.state,
        label.deliveryAddress.postalCode,
    ]
        .filter(Boolean)
        .join(", ");
    doc.text(cityStateZip, innerX, currentY, { width: innerWidth });
    currentY += 25;
    if (label.specialInstructions) {
        doc
            .moveTo(innerX, currentY)
            .lineTo(innerX + innerWidth, currentY)
            .lineWidth(0.5)
            .stroke("#dddddd");
        currentY += 10;
        doc
            .font("Helvetica-Bold")
            .fontSize(9)
            .fillColor("#cc0000")
            .text("SPECIAL INSTRUCTIONS:", innerX, currentY, { width: innerWidth });
        doc
            .font("Helvetica")
            .fontSize(10)
            .fillColor("#333333")
            .text(label.specialInstructions, innerX, currentY + 12, {
            width: innerWidth,
            height: 40,
            ellipsis: true,
        });
    }
    const footerY = y + LABEL_HEIGHT - MARGIN - 30;
    doc
        .font("Helvetica")
        .fontSize(8)
        .fillColor("#999999")
        .text(`Task: ${label.taskId.slice(-8).toUpperCase()}`, innerX, footerY + 10, {
        width: innerWidth,
        align: "left",
    });
};
const formatDate = (dateStr) => {
    const date = new Date(dateStr + "T00:00:00");
    return date.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
    });
};
