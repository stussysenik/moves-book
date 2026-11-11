import { assign, setup } from "xstate";
import { spec } from "./spec";

/**
 * Account is optional in a local-first book: the app is fully usable signed out.
 * The machine exists so "linked" can never be faked while a request is in flight.
 */
export type AuthContext = {
  email: string;
  code: string;
  attempts: number;
  error: string | null;
  mode: "sign-in" | "sign-up";
};

export type AuthEvent =
  | { type: "SET_EMAIL"; email: string }
  | { type: "SET_CODE"; code: string }
  | { type: "SUBMIT" }
  | { type: "REQUEST_SUCCEEDED" }
  | { type: "REQUEST_FAILED"; message: string }
  | { type: "VERIFY_SUCCEEDED" }
  | { type: "VERIFY_FAILED"; message: string }
  | { type: "RESEND" }
  | { type: "SIGN_OUT" }
  | { type: "CONTINUE_AS_GUEST" };

export const authSpec = spec({
  id: "auth",
  title: "Account linking",
  purpose:
    "Optional sign-in. Distinguishes 'requesting a code' from 'verifying a code' so a double tap can never fire two requests, and a failed verification keeps the email and code so the user can correct it.",
  invariants: [
    "SUBMIT is ignored unless the email looks valid and no request is in flight.",
    "Linking only happens on VERIFY_SUCCEEDED from verifying.",
    "Signing out returns to local; the book is never deleted.",
    "Guest mode is always one event away.",
  ],
  states: [
    { name: "local", summary: "Signed out; the book is local and complete." },
    { name: "requesting", summary: "Magic link requested; the button is locked." },
    { name: "verifying", summary: "Code entry; resend available." },
    { name: "checking", summary: "Code submitted and being verified; single-flight." },
    { name: "linked", summary: "Account linked; sync visible in settings." },
    { name: "error", summary: "Recoverable failure with the previous input intact." },
  ],
  events: [
    { type: "SET_EMAIL", summary: "Edit email (allowed while local or in error)." },
    { type: "SUBMIT", summary: "Request a sign-in code." },
    { type: "REQUEST_SUCCEEDED", summary: "Adapter confirms the code was sent." },
    { type: "REQUEST_FAILED", summary: "Transport or provider failure." },
    { type: "SET_CODE", summary: "Enter the six-digit code." },
    { type: "VERIFY_SUCCEEDED", summary: "Link the account." },
    { type: "VERIFY_FAILED", summary: "Wrong or expired code." },
    { type: "RESEND", summary: "Request a new code without losing the email." },
    { type: "SIGN_OUT", summary: "Unlink; keep the book." },
    { type: "CONTINUE_AS_GUEST", summary: "Dismiss auth and keep training." },
  ],
  surface: "Profile / Settings → Account, first launch (skippable)",
});

export const authMachine = setup({
  types: {
    context: {} as AuthContext,
    events: {} as AuthEvent,
  },
  guards: {
    emailValid: ({ context }) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(context.email.trim()),
    codeValid: ({ context }) => /^\d{6}$/.test(context.code.trim()),
  },
}).createMachine({
  id: "auth",
  initial: "local",
  context: { email: "", code: "", attempts: 0, error: null, mode: "sign-in" },
  states: {
    local: {
      on: {
        SET_EMAIL: { actions: assign({ email: ({ event }) => (event.type === "SET_EMAIL" ? event.email : "") }) },
        SUBMIT: {
          guard: "emailValid",
          target: "requesting",
          actions: assign({ error: null }),
        },
        CONTINUE_AS_GUEST: "local",
      },
    },
    requesting: {
      on: {
        REQUEST_SUCCEEDED: "verifying",
        REQUEST_FAILED: {
          target: "error",
          actions: assign({
            error: ({ event }) => (event.type === "REQUEST_FAILED" ? event.message : "Request failed"),
          }),
        },
        CONTINUE_AS_GUEST: "local",
      },
    },
    verifying: {
      on: {
        SET_CODE: {
          actions: assign({ code: ({ event }) => (event.type === "SET_CODE" ? event.code.slice(0, 6) : "") }),
        },
        SUBMIT: { guard: "codeValid", target: "checking" },
        RESEND: "requesting",
        CONTINUE_AS_GUEST: "local",
      },
    },
    checking: {
      on: {
        VERIFY_SUCCEEDED: "linked",
        VERIFY_FAILED: {
          target: "error",
          actions: assign({
            attempts: ({ context }) => context.attempts + 1,
            error: ({ event }) => (event.type === "VERIFY_FAILED" ? event.message : "Code rejected"),
          }),
        },
        CONTINUE_AS_GUEST: "local",
      },
    },
    linked: {
      on: {
        SIGN_OUT: {
          target: "local",
          actions: assign({ email: "", code: "", error: null, attempts: 0 }),
        },
      },
    },
    error: {
      on: {
        SET_EMAIL: { actions: assign({ email: ({ event }) => (event.type === "SET_EMAIL" ? event.email : "") }) },
        SUBMIT: { guard: "emailValid", target: "requesting", actions: assign({ error: null }) },
        RESEND: { target: "requesting", actions: assign({ error: null }) },
        CONTINUE_AS_GUEST: "local",
      },
    },
  },
});
