/** Why a reader reports a page; shared by the report dialog and the admin panel. */
export const REPORT_REASONS = [
  { value: "wrong_info", label: "ভুল তথ্য", hint: "কোনো তথ্য বা মাসআলা ভুল মনে হচ্ছে" },
  { value: "reference", label: "সূত্র বা রেফারেন্সে ভুল", hint: "আয়াত, হাদীস নম্বর বা কিতাবের নাম ভুল" },
  { value: "translation", label: "অনুবাদ বা আরবিতে ভুল", hint: "অনুবাদ, উচ্চারণ বা আরবি লেখায় ভুল" },
  { value: "typo", label: "বানান বা লেখার ভুল", hint: "বানান, যতিচিহ্ন বা ছাপার ভুল" },
  { value: "offensive", label: "আপত্তিকর বা অনুপযুক্ত", hint: "এখানে থাকা উচিত নয় এমন কিছু" },
  { value: "broken", label: "কাজ করছে না", hint: "লিংক, অডিও, ভিডিও বা বাটন কাজ করছে না" },
  { value: "other", label: "অন্য কিছু", hint: "উপরের কোনোটি নয়" },
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number]["value"];
export const REPORT_REASON_LABEL = Object.fromEntries(REPORT_REASONS.map((r) => [r.value, r.label])) as Record<ReportReason, string>;

export const REPORT_TARGETS: Record<string, string> = {
  article: "প্রবন্ধ", question: "প্রশ্নোত্তর", hadith: "হাদীস", lecture: "অডিও-ভিডিও", book: "বই", quran: "কুরআন", page: "পাতা",
};
