import { HandHeart, Heart, HeartHandshake, Frown, Sparkles, ThumbsUp, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

export type Reaction = "like" | "love" | "care" | "wow" | "sad" | "dua";

/** Facebook-style reactions drawn as icons on coloured discs (no emoji). */
export const REACTION_META: Record<Reaction, { label: string; Icon: LucideIcon; bg: string; text: string }> = {
  like: { label: "লাইক", Icon: ThumbsUp, bg: "bg-gradient-to-b from-[#3b8bf0] to-[#1662d4]", text: "text-[#1662d4]" },
  love: { label: "ভালোবাসা", Icon: Heart, bg: "bg-gradient-to-b from-[#f5546b] to-[#d9273f]", text: "text-[#d9273f]" },
  care: { label: "পাশে আছি", Icon: HeartHandshake, bg: "bg-gradient-to-b from-[#f7c04a] to-[#e39a14]", text: "text-[#c47f08]" },
  wow: { label: "বিস্ময়", Icon: Sparkles, bg: "bg-gradient-to-b from-[#a77bf3] to-[#7b48d6]", text: "text-[#7b48d6]" },
  sad: { label: "দুঃখিত", Icon: Frown, bg: "bg-gradient-to-b from-[#7aa5c4] to-[#4c7a9c]", text: "text-[#4c7a9c]" },
  dua: { label: "আমীন", Icon: HandHeart, bg: "bg-gradient-to-b from-[#20a07a] to-[#137a5b]", text: "text-[#137a5b]" },
};
export const REACTION_ORDER: Reaction[] = ["like", "love", "care", "wow", "sad", "dua"];

/** A reaction as a filled disc with a white icon. */
export function ReactionBadge({ kind, size = 20, className }: { kind: Reaction; size?: number; className?: string }) {
  const m = REACTION_META[kind];
  return (
    <span className={cn("grid shrink-0 place-items-center rounded-full text-white", m.bg, className)} style={{ width: size, height: size }} aria-hidden>
      <m.Icon style={{ width: size * 0.56, height: size * 0.56 }} strokeWidth={2.4} fill={kind === "love" || kind === "like" ? "currentColor" : "none"} />
    </span>
  );
}
