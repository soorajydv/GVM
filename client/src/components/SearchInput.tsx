import { Search } from 'lucide-react';

interface SearchInputProps {
  value: string;
  label: string;
  onChange: (value: string) => void;
}

export function SearchInput({ value, label, onChange }: SearchInputProps) {
  return (
    <div className="search">
      <Search size={16} aria-hidden />
      <input
        type="search"
        value={value}
        placeholder={label}
        aria-label={label}
        onChange={(event) => onChange(event.target.value)}
      />
    </div>
  );
}
