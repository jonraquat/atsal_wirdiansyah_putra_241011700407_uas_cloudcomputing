"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Input } from "@/components/ui/input";

interface SearchBarProps {
  value: string;
  onChange: (debouncedValue: string) => void;
  placeholder?: string;
  delayMs?: number;
}

export function SearchBar({
  value,
  onChange,
  placeholder = "Cari nama...",
  delayMs = 300,
}: SearchBarProps) {
  const [localValue, setLocalValue] = React.useState(value);

  React.useEffect(() => {
    setLocalValue(value);
  }, [value]);

  React.useEffect(() => {
    const timer = setTimeout(() => {
      if (localValue !== value) {
        onChange(localValue);
      }
    }, delayMs);

    return () => clearTimeout(timer);
  }, [localValue, value, delayMs, onChange]);

  return (
    <div className="relative w-full sm:w-56">
      <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-slate-400" />
      <Input
        type="text"
        value={localValue}
        onChange={(e) => setLocalValue(e.target.value)}
        placeholder={placeholder}
        className="pl-9 pr-8"
        aria-label="Cari nama file"
      />
      {localValue && (
        <button
          type="button"
          onClick={() => {
            setLocalValue("");
            onChange("");
          }}
          className="absolute right-2.5 top-2.5 rounded text-slate-400 hover:text-slate-600"
          aria-label="Hapus pencarian"
        >
          <X className="h-4 w-4" />
        </button>
      )}
    </div>
  );
}
