// Turns an uploaded file into text. Word, PDF and text files are read in the browser;
// photos and scanned pages are sent to the `transcribe` function.
import { callFunction, MAX_CHARS } from "./service";

export const ACCEPT = ".pdf,.docx,.txt,.md,.markdown,.csv,.html,.htm,image/*";
export const TYPES_LABEL = "PDF, Word, photo or text file";

const MAX_FILE_MB = 15;
const MAX_PDF_PAGES = 20;
const MAX_SCAN_PAGES = 10; // keep in step with the transcribe function
const LONGEST_SIDE = 2000;

/** Thrown with a message that is safe to show. */
class FileProblem extends Error {}

export interface ReadResult {
  text: string;
  /** True when a model read it from pictures, so it needs a careful look. */
  fromImage: boolean;
}

export async function readDocument(file: File): Promise<ReadResult> {
  if (file.size > MAX_FILE_MB * 1024 * 1024) throw new FileProblem(`That file is over ${MAX_FILE_MB} MB.`);
  const name = file.name.toLowerCase();
  try {
    if (file.type.startsWith("image/")) return { text: await transcribe([await photoToJpeg(file)]), fromImage: true };
    if (name.endsWith(".pdf")) return await readPdf(file);
    return { text: checkText(await readPlain(file, name)), fromImage: false };
  } catch (e) {
    if (e instanceof FileProblem || (e as Error).name === "FunctionProblem") throw e;
    throw new FileProblem(`Couldn’t read ${file.name}. Try a ${TYPES_LABEL}.`);
  }
}

function checkText(text: string) {
  const t = text.trim();
  if (!t) throw new FileProblem("There’s no text in that file.");
  if (t.length > MAX_CHARS) throw new FileProblem("That document is too long. The limit is about 20 pages.");
  return t;
}

async function readPlain(file: File, name: string) {
  if (name.endsWith(".docx")) {
    const mammoth = await import("mammoth");
    return (await mammoth.extractRawText({ arrayBuffer: await file.arrayBuffer() })).value;
  }
  if (!/\.(txt|md|markdown|csv|html?)$/.test(name)) throw new Error("unsupported");
  const text = await file.text();
  if (!/\.html?$/.test(name)) return text;
  return text.replace(/<(script|style)[\s\S]*?<\/\1>/gi, "").replace(/<[^>]+>/g, " ").replace(/[ \t]+/g, " ");
}

async function readPdf(file: File): Promise<ReadResult> {
  const pdfjs = await import("pdfjs-dist");
  pdfjs.GlobalWorkerOptions.workerSrc = (await import("pdfjs-dist/build/pdf.worker.min.mjs?url")).default;
  const task = pdfjs.getDocument({ data: await file.arrayBuffer() });
  try {
    const pdf = await task.promise.catch((e: Error) => {
      if (e.name === "PasswordException") throw new FileProblem("That PDF is password-protected. Remove the password and try again.");
      throw e;
    });
    if (pdf.numPages > MAX_PDF_PAGES) throw new FileProblem(`That PDF has ${pdf.numPages} pages. The limit is ${MAX_PDF_PAGES}.`);

    const pages: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const content = await (await pdf.getPage(n)).getTextContent();
      pages.push(content.items.map((i) => ("str" in i ? i.str + (i.hasEOL ? "\n" : "") : "")).join("").trim());
    }
    // A scanned page has little or no text of its own. If any page is like that, read them all as pictures.
    if (pages.every((p) => p.length >= 40)) return { text: checkText(pages.join("\n\n")), fromImage: false };

    if (pdf.numPages > MAX_SCAN_PAGES) throw new FileProblem(`Scanned PDFs are limited to ${MAX_SCAN_PAGES} pages.`);
    const images: string[] = [];
    for (let n = 1; n <= pdf.numPages; n++) {
      const page = await pdf.getPage(n);
      const size = page.getViewport({ scale: 1 });
      const viewport = page.getViewport({ scale: LONGEST_SIDE / Math.max(size.width, size.height) });
      const canvas = document.createElement("canvas");
      canvas.width = Math.round(viewport.width);
      canvas.height = Math.round(viewport.height);
      await page.render({ canvas, viewport }).promise;
      images.push(canvas.toDataURL("image/jpeg", 0.8));
    }
    return { text: await transcribe(images), fromImage: true };
  } finally {
    void task.destroy();
  }
}

/** Shrinks a phone photo and turns it the right way up. */
async function photoToJpeg(file: File) {
  const image = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new FileProblem("We couldn’t open that picture. Save it as JPG or PNG and try again.");
  });
  const scale = Math.min(1, LONGEST_SIDE / Math.max(image.width, image.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(image.width * scale);
  canvas.height = Math.round(image.height * scale);
  const context = canvas.getContext("2d")!;
  context.fillStyle = "#fff"; // transparent PNGs would otherwise turn black
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(image, 0, 0, canvas.width, canvas.height);
  image.close();
  return canvas.toDataURL("image/jpeg", 0.85);
}

async function transcribe(images: string[]) {
  const data = await callFunction<{ text?: string }>("transcribe", { images });
  return checkText(data.text ?? "");
}
