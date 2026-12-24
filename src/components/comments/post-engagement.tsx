"use client";
import { Comments } from "@/components/comments/comments";
import { PostReactions } from "@/components/comments/post-reactions";

type TargetType = "question" | "article" | "hadith" | "lecture";

/** Reactions (with share and report) and the comment thread, as the lower parts of a post card, split by dividers. */
export function PostEngagement({ type, id, title, commentsTitle }: { type: TargetType; id: string | number; title: string; commentsTitle?: string }) {
  return (
    <>
      <div className="border-t"><PostReactions type={type} id={id} title={title} /></div>
      <div className="border-t"><Comments type={type} id={id} title={commentsTitle} bare /></div>
    </>
  );
}
