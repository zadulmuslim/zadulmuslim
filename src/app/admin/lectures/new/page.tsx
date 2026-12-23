import type { Metadata } from "next";
import { PageHeader } from "@/components/admin/page-header";
import { LectureForm } from "@/components/admin/library-forms";

export const metadata: Metadata = { title: "নতুন অডিও-ভিডিও" };

export default function NewLecture() {
  return (
    <>
      <PageHeader title="নতুন অডিও-ভিডিও" />
      <LectureForm />
    </>
  );
}
