"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useRef, useState } from "react";
import { FileText, Upload as UploadIcon, X } from "lucide-react";
import { uploadContract, ApiError } from "@/lib/api/api-client";

const ACCEPTED_MIME = [
  "application/pdf",
  "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
];
const ACCEPTED_EXT = [".pdf", ".docx"];
const MAX_SIZE = 10 * 1024 * 1024;

type State =
  | { kind: "idle" }
  | { kind: "selected"; file: File }
  | { kind: "uploading"; file: File }
  | { kind: "trial-exhausted"; message: string }
  | { kind: "error"; message: string };

export function UploadDropzone() {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement>(null);
  const [state, setState] = useState<State>({ kind: "idle" });
  const [isDragging, setIsDragging] = useState(false);

  const validate = useCallback((file: File): string | null => {
    const nameLower = file.name.toLowerCase();
    const extOk = ACCEPTED_EXT.some((ext) => nameLower.endsWith(ext));
    const mimeOk = ACCEPTED_MIME.includes(file.type);
    if (!extOk && !mimeOk) {
      return "Only PDF and DOCX files are accepted.";
    }
    if (file.size > MAX_SIZE) {
      return `File is too large. Maximum size is 10 MB.`;
    }
    if (file.size === 0) {
      return "File is empty.";
    }
    return null;
  }, []);

  const handleFile = useCallback(
    (file: File) => {
      const error = validate(file);
      if (error) {
        setState({ kind: "error", message: error });
        return;
      }
      setState({ kind: "selected", file });
    },
    [validate]
  );

  const handleDrop = useCallback(
    (e: React.DragEvent<HTMLDivElement>) => {
      e.preventDefault();
      setIsDragging(false);
      const file = e.dataTransfer.files?.[0];
      if (file) handleFile(file);
    },
    [handleFile]
  );

  const handleDragOver = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
  }, []);

  const handleDragLeave = useCallback((e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(false);
  }, []);

  const handleChange = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0];
      if (file) handleFile(file);
      e.target.value = "";
    },
    [handleFile]
  );

  const handleSubmit = useCallback(async () => {
    if (state.kind !== "selected") return;
    const { file } = state;
    setState({ kind: "uploading", file });
    try {
      const response = await uploadContract(file);
      router.push(`/contract/${response.id}`);
    } catch (err) {
      if (err instanceof ApiError && err.status === 402) {
        setState({ kind: "trial-exhausted", message: err.message });
        return;
      }
      const message = err instanceof ApiError ? err.message : "Upload failed. Please try again.";
      setState({ kind: "error", message });
    }
  }, [state, router]);

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  if (state.kind === "selected" || state.kind === "uploading") {
    return (
      <FileSelected
        file={state.file}
        uploading={state.kind === "uploading"}
        onSubmit={handleSubmit}
        onClear={reset}
      />
    );
  }

  return (
    <div className="mt-9">
      <div
        onDrop={handleDrop}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onClick={() => inputRef.current?.click()}
        role="button"
        tabIndex={0}
        aria-label="Drop a contract here or click to choose a file"
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " ") {
            e.preventDefault();
            inputRef.current?.click();
          }
        }}
        className={`ease-out-strong relative flex cursor-pointer flex-col items-center rounded-[2px] border border-dashed px-8 py-16 text-center transition-colors duration-150 md:py-24 ${
          isDragging
            ? "border-foreground bg-hi"
            : "border-edge hover:border-foreground/60 bg-gradient-to-b from-[var(--hi)] to-transparent to-60%"
        }`}
      >
        <input
          ref={inputRef}
          type="file"
          accept=".pdf,.docx,application/pdf,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
          onChange={handleChange}
          className="sr-only"
          tabIndex={-1}
        />

        <span
          aria-hidden
          className="border-foreground flex size-[26px] items-center justify-center border-[1.5px]"
        >
          <span className="bg-foreground size-[9px]" />
        </span>

        <h2 className="font-display mt-6 mb-2.5 text-[1.5rem] leading-[1.15] font-medium tracking-[-0.024em] md:text-[1.75rem]">
          Drop a contract here
        </h2>
        <p className="text-fg-2 text-[0.9375rem] leading-[1.6] font-light md:text-[1rem]">
          PDF or DOCX, up to 10 MB.
        </p>

        <span className="border-edge hover:bg-hi text-foreground mt-6 rounded-[2px] border px-6 py-3.5 text-[0.875rem] leading-none font-medium transition-colors duration-150">
          Browse files
        </span>
      </div>

      <ul className="text-fg-3 mt-6 flex flex-col gap-2 font-mono text-[0.625rem] leading-[1.6] tracking-[0.14em] uppercase sm:flex-row sm:gap-8">
        <li>NDA · MSA · SOW · DPA · Terms</li>
        <li>Private to your account</li>
        <li>Delete anytime</li>
      </ul>

      {state.kind === "error" && <ErrorMessage message={state.message} />}
      {state.kind === "trial-exhausted" && <TrialExhaustedNotice message={state.message} />}
    </div>
  );
}

function FileSelected({
  file,
  uploading,
  onSubmit,
  onClear,
}: {
  file: File;
  uploading: boolean;
  onSubmit: () => void;
  onClear: () => void;
}) {
  return (
    <div className="mt-9">
      <div className="border-border bg-card shadow-float-sm flex items-center gap-3.5 rounded-[2px] border px-6 py-5">
        <span
          aria-hidden
          className="border-fg-3 flex h-[18px] w-[14px] flex-none items-end justify-center border pb-1"
        >
          <span className="bg-fg-3 block h-px w-1.5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-foreground truncate text-[0.9375rem] leading-none">{file.name}</p>
          <p className="text-fg-3 mt-2 font-mono text-[0.625rem] leading-none tracking-[0.14em] uppercase">
            {formatSize(file.size)} &middot; {fileKind(file)}
          </p>
        </div>
        {!uploading && (
          <button
            type="button"
            onClick={onClear}
            aria-label="Remove file"
            className="text-fg-3 hover:text-foreground shrink-0 font-mono text-[0.9375rem] leading-none transition-colors duration-150"
          >
            &times;
          </button>
        )}
      </div>

      <div className="mt-6 flex flex-wrap items-center gap-5">
        <button
          type="button"
          onClick={onSubmit}
          disabled={uploading}
          className="bg-foreground text-background shadow-float-sm rounded-[2px] px-6 py-4 text-[0.875rem] leading-none font-medium transition-opacity duration-200 hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-60"
        >
          {uploading ? "Uploading…" : "Analyze contract"}
        </button>
        {!uploading && (
          <button
            type="button"
            onClick={onClear}
            className="text-fg-2 hover:text-foreground text-[0.875rem] transition-colors duration-150"
          >
            Choose a different file
          </button>
        )}
      </div>
    </div>
  );
}

function ErrorMessage({ message }: { message: string }) {
  return (
    <div className="border-destructive/40 bg-destructive/5 mt-5 rounded-[2px] border px-4 py-3.5">
      <p className="text-destructive-ink mb-1.5 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
        Upload error
      </p>
      <p className="text-foreground text-[0.875rem] font-light">{message}</p>
    </div>
  );
}

function TrialExhaustedNotice({ message }: { message: string }) {
  return (
    <div className="border-border bg-card shadow-float-sm mt-5 rounded-[2px] border px-5 py-5">
      <p className="text-fg-3 mb-2 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
        Free trial used
      </p>
      <p className="text-foreground mb-4 text-[0.9375rem] leading-[1.6] font-light">{message}</p>
      <Link
        href="/settings#api-keys"
        className="bg-foreground text-background inline-block rounded-[2px] px-5 py-3 text-[0.8125rem] leading-none font-medium transition-opacity duration-150 hover:opacity-90"
      >
        Add your API key
      </Link>
    </div>
  );
}

function formatSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function fileKind(file: File): string {
  const name = file.name.toLowerCase();
  if (name.endsWith(".pdf") || file.type === "application/pdf") return "PDF";
  if (name.endsWith(".docx")) return "DOCX";
  return "Document";
}
