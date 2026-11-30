// Kept separate from extract.js so the upload form doesn't load the PDF/DOCX readers.

export const ACCEPTED_EXTENSIONS = ["pdf", "docx"];

export function fileExtension(file) {
  return (file?.name?.split(".").pop() || "").toLowerCase();
}

/** Returns an error message, or null when the file can be read. */
export function validateFile(file) {
  if (!file) return "Please choose a file.";
  const ext = fileExtension(file);
  if (ext === "doc") return "Old .doc files can't be read. In Word, use Save As → .docx or PDF, then upload that.";
  if (!ACCEPTED_EXTENSIONS.includes(ext)) return "Please upload a PDF or DOCX file.";
  if (file.size > 10 * 1024 * 1024) return "File must be under 10MB.";
  return null;
}

