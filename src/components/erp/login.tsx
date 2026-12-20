import { useEffect, useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, ArrowRight } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo, ProductArt, Field } from "./shared";
import { toast } from "sonner";
import { createAccount, readAccount, signIn } from "@/lib/erp/auth";

export function LoginPage() {
  const [show, setShow] = useState(false);
  const [setup, setSetup] = useState(false);
  const [checked, setChecked] = useState(false);
  const [busy, setBusy] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    setSetup(!readAccount());
    setChecked(true);
  }, []);

  async function submit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    const email = String(form.get("email") ?? "");
    const password = String(form.get("password") ?? "");
    const remember = form.get("remember") === "on";
    setBusy(true);
    try {
      if (setup) {
        const confirmation = String(form.get("confirmation") ?? "");
        if (password !== confirmation) throw new Error("Passwords do not match.");
        await createAccount({
          name: String(form.get("name") ?? ""),
          email,
          password,
          remember,
        });
        toast.success("Account created");
      } else {
        await signIn(email, password, remember);
        toast.success("Signed in");
      }
      void navigate({ to: "/" });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : "Sign in failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="login-page">
      <section className="login-brand">
        <Link to="/login" className="brand">
          <BrandLogo />
          <div>
            <strong>Gamage ERP</strong>
            <small>INTELLIGENT BUSINESS MANAGEMENT</small>
          </div>
        </Link>
        <div>
          <h1>
            Gamage Spices.
            <br />
            One business.
            <br />
            One connected workspace.
          </h1>
          <p>Rooted in Ceylon. Built for the way you work.</p>
          <div className="login-products">
            <ProductArt />
            <ProductArt rice />
            <ProductArt />
          </div>
        </div>
        <small>GPRW · Sri Lanka</small>
      </section>
      <section className="login-form-wrap">
        <form className="login-form" onSubmit={submit}>
          <h1>{setup ? "Create your account" : "Welcome back"}</h1>
          <p>
            {setup
              ? "Create the administrator account. You can add other users and assign their roles in User Management."
              : "Sign in to your Gamage ERP workspace."}
          </p>
          {setup && (
            <Field label="Name">
              <input name="name" autoComplete="name" placeholder="Your name" required />
            </Field>
          )}
          <Field label="Email address">
            <input
              type="email"
              name="email"
              autoComplete="username"
              placeholder="you@company.com"
              required
            />
          </Field>
          <Field label="Password">
            <div className="password-field">
              <input
                type={show ? "text" : "password"}
                name="password"
                autoComplete={setup ? "new-password" : "current-password"}
                placeholder="Enter your password"
                required
                minLength={6}
              />
              <Button
                variant="ghost"
                size="icon"
                type="button"
                aria-label={show ? "Hide password" : "Show password"}
                onClick={() => setShow(!show)}
              >
                {show ? <EyeOff /> : <Eye />}
              </Button>
            </div>
          </Field>
          {setup && (
            <Field label="Confirm password">
              <input
                type={show ? "text" : "password"}
                name="confirmation"
                autoComplete="new-password"
                placeholder="Enter your password again"
                required
                minLength={6}
              />
            </Field>
          )}
          <div className="login-meta">
            <label>
              <input type="checkbox" name="remember" />
              Remember me
            </label>
            {!setup && (
              <Button
                variant="link"
                size="sm"
                type="button"
                onClick={() =>
                  toast.info("Password recovery is not available here. Contact your administrator.")
                }
              >
                Forgot password?
              </Button>
            )}
          </div>
          <Button type="submit" disabled={busy || !checked}>
            {setup ? "Create account" : "Sign in"}
            <ArrowRight />
          </Button>
        </form>
      </section>
    </div>
  );
}
