import { UploadDropzone } from "@/components/upload/upload-dropzone";
import { TrialMeter } from "@/components/upload/trial-meter";

export default function UploadPage() {
  return (
    <div >
      <header>
        <h1 className="font-display text-[1.875rem] leading-tight font-medium tracking-[-0.03em] md:text-[2.375rem] md:leading-[1.08]">
          Upload for analysis
        </h1>
        <p className="text-fg-2 mt-3.5 max-w-155 text-[0.9375rem] leading-[1.65] font-light md:text-[1rem]">
          ClauseGuard will parse the document, classify every clause, and return a risk breakdown
          with suggested redlines. The whole pass usually finishes in under a minute.
        </p>
        <div className="mt-5">
          <TrialMeter />
        </div>
      </header>

      <UploadDropzone />
    </div>
  );
}