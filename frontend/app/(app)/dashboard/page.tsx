import { Dossier } from "@/components/dashboard/dossier";
import { listContracts, ApiError } from "@/lib/api/api-client";
import type { ContractSummary } from "@/lib/api/api-client";
import Link from "next/link";

export default async function DashboardPage() {
  let contracts: ContractSummary[] = [];
  let fetchError: string | null = null;

  try {
    const response = await listContracts({ size: 50 });
    contracts = response.items;
  } catch (err) {
    // The (app) layout guarantees a session, so 401 here would only mean
    // the session expired between the layout check and this fetch. Treat
    // all errors uniformly as a connection problem; refreshing re-triggers
    // the layout's session check.
    fetchError =
      err instanceof ApiError
        ? `Couldn't reach the analysis server (${err.status}).`
        : "Couldn't reach the analysis server.";
  }

  return (
    <div>
      <header className="flex flex-col gap-6 md:flex-row md:items-start md:justify-between md:gap-10">
        <div>
          <h1 className="font-display text-[1.875rem] leading-tight font-medium tracking-[-0.03em] md:text-[2.375rem] md:leading-[1.08]">
            Your dossier
          </h1>
          <p className="text-fg-2 mt-3 max-w-145 text-[0.9375rem] leading-[1.6] font-light md:text-[1rem]">
            Every contract you&rsquo;ve uploaded, with its current risk reading and analysis status.
          </p>
        </div>
        <Link
          href="/upload"
          className="bg-foreground text-background shadow-float-sm shrink-0 rounded-xs px-6 py-4 text-center text-[0.875rem] leading-none font-medium transition-opacity duration-200 hover:opacity-90"
        >
          Upload contract
        </Link>
      </header>

      {fetchError ? <ErrorState message={fetchError} /> : <Dossier initialContracts={contracts} />}
    </div>
  );
}

function ErrorState({ message }: { message: string }) {
  return (
    <div className="border-destructive/40 bg-destructive/5 mt-10 flex flex-col items-center rounded-[2px] border px-6 py-16 text-center">
      <p className="text-destructive-ink mb-4 font-mono text-[0.625rem] leading-none font-medium tracking-[0.16em] uppercase">
        Connection error
      </p>
      <h2 className="font-display mb-3 text-[1.5rem] leading-tight font-medium">
        Something&rsquo;s off between here and the backend
      </h2>
      <p className="text-fg-2 max-w-[52ch] text-[0.9375rem] leading-[1.6] font-light">{message}</p>
    </div>
  );
}
