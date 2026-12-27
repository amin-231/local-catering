/**
 * @fileoverview Customer authentication page supporting both sign-in and new
 * account registration, with an optional link to the admin portal.
 */
import { useState, type FormEvent } from "react";
import { sendPasswordResetEmail } from "firebase/auth";
import { LogIn, User as UserIcon, UserPlus } from "lucide-react";
import { auth } from "../../../lib/firebase";
import {
  getShowcaseSlotDef,
  useShowcaseMedia,
} from "../../../lib/showcaseMedia";
import ShowcaseImage from "../../shared/ShowcaseImage";
import { signInCustomer, signUpCustomer } from "./authActions";

/** Props for {@link CustomerLogin}. */
interface CustomerLoginProps {
  /** Called after successful sign-in or account creation. */
  onSuccess: () => void;
  /** Optional handler to navigate to the admin login page. */
  onAdminLoginClick?: () => void;
}

/**
 * Renders a tabbed sign-in / create-account card and delegates Firebase Auth
 * and Firestore customer syncing to {@link signInCustomer} / {@link signUpCustomer}.
 */
export default function CustomerLogin({
  onSuccess,
  onAdminLoginClick,
}: CustomerLoginProps) {
  const { showcaseMedia } = useShowcaseMedia();
  const loginSlotDef = getShowcaseSlotDef("login-welcome");
  const loginSlotSaved = showcaseMedia["login-welcome"];
  const [isSignUp, setIsSignUp] = useState(false);
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [resetting, setResetting] = useState(false);
  const [loading, setLoading] = useState(false);

  const handleForgotPassword = async () => {
    setError("");
    setNotice("");
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Enter your email address above, then click Forgot password?");
      return;
    }

    setResetting(true);
    try {
      await sendPasswordResetEmail(auth, trimmed);
      setNotice(
        `Password reset email sent to ${trimmed}. Check your inbox (and spam folder).`,
      );
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not send password reset email.";
      setError(msg.replace("Firebase: ", ""));
    } finally {
      setResetting(false);
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setError("");
    setNotice("");
    setLoading(true);

    try {
      const errMessage = isSignUp
        ? await signUpCustomer({ name, phone, email, password })
        : await signInCustomer({ email, password });

      if (errMessage) {
        setError(errMessage);
        return;
      }

      onSuccess();
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Could not complete request. Please try again.";
      // Strip Firebase's generic prefix for cleaner customer-facing error messages.
      setError(msg.replace("Firebase: ", ""));
    } finally {
      setLoading(false);
    }
  };

  return (
    <main className="max-w-4xl mx-auto px-4 py-10 sm:py-12">
      <div className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-sm grid md:grid-cols-2">
        {/* Visual Welcome Panel */}
        <div className="relative bg-gradient-to-br from-amber-700 via-amber-800 to-stone-900 min-h-[200px] md:min-h-[540px] flex flex-col justify-end overflow-hidden">
          {loginSlotSaved?.dataUrl && (
            <ShowcaseImage
              src={loginSlotSaved.dataUrl}
              alt={loginSlotSaved.alt || loginSlotDef.defaultAlt}
              className="absolute inset-0 w-full h-full object-cover"
              loading="eager"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-950/75 via-slate-900/25 to-transparent" />
          <div className="relative p-6 sm:p-8 text-white space-y-2">
            <span className="inline-flex items-center rounded-full bg-white/20 backdrop-blur-sm border border-white/25 px-3 py-1 text-[11px] font-medium text-amber-50">
              Local Catering Kitchen
            </span>
            <h2 className="text-xl sm:text-2xl font-bold leading-snug">
              Welcome back to homemade flavors.
            </h2>
            <p className="text-xs sm:text-sm text-amber-50/90 leading-relaxed">
              Sign in to submit catering requests, save your dietary &amp; spice
              preferences, and track every order live.
            </p>
          </div>
        </div>

        {/* Auth Form Panel */}
        <div className="p-7 sm:p-9 space-y-6 flex flex-col justify-center">
          <div className="space-y-1.5">
            <div className="flex items-center gap-2.5">
              <div className="h-10 w-10 rounded-xl bg-amber-100 text-amber-700 flex items-center justify-center shrink-0">
                <UserIcon className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold text-slate-900">
                {isSignUp ? "Create Account" : "Customer Login"}
              </h1>
            </div>
            <p className="text-sm text-slate-500">
              {isSignUp
                ? "Sign up to place catering orders and track their status."
                : "Sign in to place orders and view your order history."}
            </p>
          </div>

        <div className="grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1">
          <button
            type="button"
            onClick={() => {
              setIsSignUp(false);
              setError("");
              setNotice("");
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              !isSignUp
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setIsSignUp(true);
              setError("");
              setNotice("");
            }}
            className={`rounded-lg py-1.5 text-xs font-semibold cursor-pointer transition-colors ${
              isSignUp
                ? "bg-white text-slate-900 shadow-sm"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            Create Account
          </button>
        </div>

        {error && (
          <div className="rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-xs text-red-700">
            {error}
          </div>
        )}

        {notice && (
          <div className="rounded-lg bg-emerald-50 border border-emerald-200 px-3 py-2 text-xs text-emerald-800">
            {notice}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          {isSignUp && (
            <>
              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Full Name *
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder="Your full name"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-600 mb-1">
                  Phone Number *
                </label>
                <input
                  type="tel"
                  required
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="Phone number"
                  className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                />
              </div>
            </>
          )}

          <div>
            <label className="block text-xs font-medium text-slate-600 mb-1">
              Email Address *
            </label>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-medium text-slate-600">
                Password *
              </label>
              {!isSignUp && (
                <button
                  type="button"
                  disabled={resetting}
                  onClick={handleForgotPassword}
                  className="text-[11px] font-medium text-blue-600 hover:underline disabled:opacity-60 cursor-pointer"
                >
                  {resetting ? "Sending..." : "Forgot password?"}
                </button>
              )}
            </div>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder={
                isSignUp ? "At least 6 characters" : "Enter password"
              }
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-amber-600 py-2.5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50 transition-colors cursor-pointer"
          >
            {isSignUp ? (
              <>
                <UserPlus className="w-4 h-4" />
                {loading ? "Creating Account..." : "Create Account"}
              </>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                {loading ? "Signing In..." : "Sign In"}
              </>
            )}
          </button>
        </form>

        {onAdminLoginClick && (
          <div className="border-t border-slate-200 pt-4 text-center">
            <button
              type="button"
              onClick={onAdminLoginClick}
              className="text-xs font-medium text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              Admin Login
            </button>
          </div>
        )}
        </div>
      </div>
    </main>
  );
}
