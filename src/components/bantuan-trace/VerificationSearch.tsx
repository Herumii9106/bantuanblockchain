import { ArrowUpRight, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type VerificationSearchProps = {
  value: string;
  onChange: (value: string) => void;
  onSearch: () => void;
  error?: string;
  compact?: boolean;
};

export function VerificationSearch({ value, onChange, onSearch, error, compact = false }: VerificationSearchProps) {
  return (
    <form
      className="grid gap-3"
      onSubmit={(event) => {
        event.preventDefault();
        onSearch();
      }}
    >
      <label className="field-label" htmlFor={compact ? "verify-code-compact" : "verify-code-main"}>
        Kode catatan
      </label>
      <div className="flex flex-col gap-2 sm:flex-row">
        <Input
          id={compact ? "verify-code-compact" : "verify-code-main"}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          placeholder="BT-001"
          autoCapitalize="characters"
          aria-invalid={Boolean(error)}
          className="h-11 font-mono"
        />
        <Button type="submit" size="lg" className="h-11 shrink-0">
          <Search aria-hidden="true" />
          Periksa
          <ArrowUpRight aria-hidden="true" />
        </Button>
      </div>
      {error ? <p className="error-message" role="alert">{error}</p> : null}
      {!compact ? <p className="field-help">Masukkan kode anonim yang tercantum pada bukti penyaluran.</p> : null}
    </form>
  );
}