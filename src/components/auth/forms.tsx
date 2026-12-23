"use client";
import { useActionState } from "react";
import { keepValues } from "@/lib/keep-form";
import Link from "next/link";
import { requestPasswordReset, signIn, signUp, updatePassword, changePassword } from "@/app/actions/auth";
import { FloatingInput } from "@/components/ui/floating-input";
import { SubmitButton } from "@/components/ui/submit-button";
import { FieldError, FormMessage, type FormState } from "@/components/ui/form-message";
import { Captcha } from "./captcha";
import type { CaptchaChallenge } from "@/lib/captcha-types";

export function LoginForm({ next, initialState = null, captcha }: { next?: string; initialState?: FormState; captcha?: CaptchaChallenge }) {
  const [state, action, pending] = useActionState(signIn, initialState);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4" noValidate>
      <input type="hidden" name="next" value={next ?? ""} />
      <FormMessage state={state} />
      <div>
        <FloatingInput id="email" label="ইমেইল" type="email" name="email" autoComplete="email" required invalid={Boolean(state?.fieldErrors?.email)} />
        <FieldError state={state} name="email" />
      </div>
      <div>
        <FloatingInput id="password" label="পাসওয়ার্ড" type="password" name="password" autoComplete="current-password" required invalid={Boolean(state?.fieldErrors?.password)} />
        <FieldError state={state} name="password" />
      </div>
      <Captcha initial={captcha} resetKey={state} error={state?.fieldErrors?.captcha_answer?.[0]} />
      <div className="flex items-center justify-between gap-3">
        <label className="flex cursor-pointer items-center gap-2 text-sm">
          <input type="checkbox" name="remember" className="size-4 accent-[var(--primary)]" />
          <span>আমাকে মনে রাখুন</span>
        </label>
        <Link href="/forgot-password" className="text-sm text-muted-foreground hover:text-primary hover:underline">পাসওয়ার্ড ভুলে গেছেন?</Link>
      </div>
      <SubmitButton pending={pending} className="w-full" pendingText="লগইন হচ্ছে…">লগইন</SubmitButton>
    </form>
  );
}

export function SignupForm({ captcha }: { captcha?: CaptchaChallenge }) {
  const [state, action, pending] = useActionState(signUp, null);
  if (state?.ok) return <FormMessage state={state} />;
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div>
        <FloatingInput id="name" label="নাম" name="name" autoComplete="name" required invalid={Boolean(state?.fieldErrors?.name)} />
        <FieldError state={state} name="name" />
      </div>
      <div>
        <FloatingInput id="email" label="ইমেইল" type="email" name="email" autoComplete="email" required invalid={Boolean(state?.fieldErrors?.email)} />
        <FieldError state={state} name="email" />
      </div>
      <div>
        <FloatingInput id="password" label="পাসওয়ার্ড" type="password" name="password" autoComplete="new-password" minLength={8} required invalid={Boolean(state?.fieldErrors?.password)} />
        <FieldError state={state} name="password" />
      </div>
      <div>
        <FloatingInput id="confirm" label="পাসওয়ার্ড আবার লিখুন" type="password" name="confirm" autoComplete="new-password" required invalid={Boolean(state?.fieldErrors?.confirm)} />
        <FieldError state={state} name="confirm" />
      </div>
      <Captcha initial={captcha} resetKey={state} error={state?.fieldErrors?.captcha_answer?.[0]} />
      <SubmitButton pending={pending} className="w-full" pendingText="অ্যাকাউন্ট খোলা হচ্ছে…">অ্যাকাউন্ট খুলুন</SubmitButton>
    </form>
  );
}

export function ForgotPasswordForm({ initialState = null, captcha }: { initialState?: FormState; captcha?: CaptchaChallenge }) {
  const [state, action, pending] = useActionState(requestPasswordReset, initialState);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div>
        <FloatingInput id="email" label="অ্যাকাউন্টের ইমেইল" type="email" name="email" autoComplete="email" required invalid={Boolean(state?.fieldErrors?.email)} />
      </div>
      <Captcha initial={captcha} resetKey={state} error={state?.fieldErrors?.captcha_answer?.[0]} />
      <SubmitButton pending={pending} className="w-full" pendingText="পাঠানো হচ্ছে…">রিসেট লিংক পাঠান</SubmitButton>
    </form>
  );
}

export function ResetPasswordForm() {
  const [state, action, pending] = useActionState(updatePassword, null);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div>
        <FloatingInput id="password" label="নতুন পাসওয়ার্ড" type="password" name="password" autoComplete="new-password" minLength={8} required invalid={Boolean(state?.fieldErrors?.password)} />
        <FieldError state={state} name="password" />
      </div>
      <div>
        <FloatingInput id="confirm" label="নতুন পাসওয়ার্ড আবার লিখুন" type="password" name="confirm" autoComplete="new-password" required invalid={Boolean(state?.fieldErrors?.confirm)} />
        <FieldError state={state} name="confirm" />
      </div>
      <SubmitButton pending={pending} className="w-full" pendingText="সংরক্ষণ হচ্ছে…">পাসওয়ার্ড পরিবর্তন করুন</SubmitButton>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, null);
  return (
    <form action={action} onSubmit={keepValues(action)} className="space-y-4" noValidate>
      <FormMessage state={state} />
      <div>
        <FloatingInput id="current" label="বর্তমান পাসওয়ার্ড" type="password" name="current" autoComplete="current-password" required invalid={Boolean(state?.fieldErrors?.current)} />
        <Link href="/forgot-password" className="mt-1 inline-block text-xs text-muted-foreground hover:text-primary hover:underline">বর্তমান পাসওয়ার্ড মনে নেই?</Link>
        <FieldError state={state} name="current" />
      </div>
      <div>
        <FloatingInput id="password" label="নতুন পাসওয়ার্ড" type="password" name="password" autoComplete="new-password" minLength={8} required invalid={Boolean(state?.fieldErrors?.password)} />
        <FieldError state={state} name="password" />
      </div>
      <div>
        <FloatingInput id="confirm" label="নতুন পাসওয়ার্ড আবার লিখুন" type="password" name="confirm" autoComplete="new-password" required invalid={Boolean(state?.fieldErrors?.confirm)} />
        <FieldError state={state} name="confirm" />
      </div>
      <SubmitButton pending={pending} className="w-full" pendingText="সংরক্ষণ হচ্ছে…">পাসওয়ার্ড পরিবর্তন করুন</SubmitButton>
    </form>
  );
}
