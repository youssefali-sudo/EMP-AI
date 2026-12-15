const MAX_EXTRACTED_CHARS = 18_000;
const MAX_PDF_PAGES = 35;
const MAX_SHEETS = 8;
const MAX_ROWS_PER_SHEET = 1_000;

function trimOutput(value: string, label: string): string {
  const clean = value.replace(/\u0000/g, "").trim();
  if (!clean) throw new Error("لم أستطع استخراج نص مقروء من " + label + ".");
  return clean.slice(0, MAX_EXTRACTED_CHARS);
}

async function extractPdf(file: File): Promise<string> {
  const pdfjs = await import("pdfjs-dist/legacy/build/pdf.mjs");
  pdfjs.GlobalWorkerOptions.workerSrc = new URL(
    "pdfjs-dist/legacy/build/pdf.worker.min.mjs",
    import.meta.url
  ).toString();

  const task = pdfjs.getDocument({
    data: new Uint8Array(await file.arrayBuffer()),
    isEvalSupported: false,
    useWorkerFetch: false
  });
  const pdf = await task.promise;
  const pages: string[] = [];
  const pageLimit = Math.min(pdf.numPages, MAX_PDF_PAGES);

  for (let pageNumber = 1; pageNumber <= pageLimit; pageNumber++) {
    const page = await pdf.getPage(pageNumber);
    const content = await page.getTextContent();
    const text = content.items
      .map((item) => "str" in item && typeof item.str === "string" ? item.str : "")
      .filter(Boolean)
      .join(" ");
    if (text.trim()) pages.push("[صفحة " + pageNumber + "]\n" + text);
    if (pages.join("\n").length >= MAX_EXTRACTED_CHARS) break;
  }

  const note = pdf.numPages > pageLimit
    ? "\n[تمت قراءة أول " + pageLimit + " صفحة من أصل " + pdf.numPages + " صفحة.]"
    : "";
  return trimOutput(
    "المستند: " + file.name + "\nعدد الصفحات: " + pdf.numPages + "\n\n" + pages.join("\n\n") + note,
    "ملف PDF"
  );
}

async function extractDocx(file: File): Promise<string> {
  const mammoth = await import("mammoth");
  const result = await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() });
  const warnings = result.messages?.length
    ? "\n[ملاحظة: قد لا تظهر بعض عناصر التنسيق والجداول كما في الملف الأصلي.]"
    : "";
  return trimOutput("المستند: " + file.name + "\n\n" + result.value + warnings, "ملف Word");
}

async function extractSpreadsheet(file: File): Promise<string> {
  const XLSX = await import("xlsx");
  const workbook = XLSX.read(await file.arrayBuffer(), { type: "array" });
  const sections: string[] = [];

  for (const sheetName of workbook.SheetNames.slice(0, MAX_SHEETS)) {
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      raw: false,
      blankrows: false
    }).slice(0, MAX_ROWS_PER_SHEET);
    const table = rows
      .map((row) => row.map((cell) => String(cell ?? "").replace(/\s+/g, " ").trim()).join(" | "))
      .filter((row) => row.replace(/[|\s]/g, "").length > 0)
      .join("\n");
    if (table) sections.push("[ورقة: " + sheetName + "]\n" + table);
  }

  const note = workbook.SheetNames.length > MAX_SHEETS
    ? "\n[تمت قراءة أول " + MAX_SHEETS + " أوراق فقط من أصل " + workbook.SheetNames.length + ".]"
    : "";
  return trimOutput("جدول البيانات: " + file.name + "\n\n" + sections.join("\n\n") + note, "ملف جدول بيانات");
}

export async function parseDocumentFile(file: File): Promise<string> {
  if (file.size > 8 * 1024 * 1024) {
    throw new Error("الحد الأقصى للمستند المرفق 8 MB.");
  }

  const extension = file.name.split(".").pop()?.toLowerCase() || "";
  if (extension === "pdf" || file.type === "application/pdf") return extractPdf(file);
  if (extension === "docx") return extractDocx(file);
  if (["xlsx", "xls", "csv"].includes(extension)) return extractSpreadsheet(file);
  if (["txt", "md", "json", "html", "xml"].includes(extension) || file.type.startsWith("text/")) {
    return trimOutput(await file.text(), "الملف النصي");
  }

  throw new Error("نوع المستند غير مدعوم. استخدم PDF أو DOCX أو XLSX أو XLS أو CSV أو TXT أو MD أو JSON أو HTML أو XML.");
}
