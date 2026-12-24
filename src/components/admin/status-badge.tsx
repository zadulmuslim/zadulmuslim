import { cn } from "@/lib/utils";

const MAP: Record<string, { label: string; className: string }> = {
  draft: { label: "খসড়া", className: "bg-[#eef1f3] text-[#4a5a65]" },
  published: { label: "প্রকাশিত", className: "bg-[#e6f4ec] text-[#1f6b45]" },
  archived: { label: "আর্কাইভ", className: "bg-[#eef1f3] text-[#6b7a85]" },
  pending: { label: "অপেক্ষমাণ", className: "bg-[#fbf3e2] text-[#7a520f]" },
  in_review: { label: "পর্যালোচনায়", className: "bg-[#e7f3fa] text-primary" },
  answered: { label: "উত্তর প্রকাশিত", className: "bg-[#e6f4ec] text-[#1f6b45]" },
  rejected: { label: "বাতিল", className: "bg-[#fdf0ef] text-[#a1352b]" },
};

export function StatusBadge({ status }: { status: string }) {
  const s = MAP[status] ?? { label: status, className: "" };
  return <span className={cn("inline-flex items-center gap-1 whitespace-nowrap rounded-full px-2.5 py-0.5 text-[12px] font-semibold before:size-1.5 before:rounded-full before:bg-current before:opacity-70", s.className)}>{s.label}</span>;
}
