import { useState } from "react";
import { Link, useNavigate } from "@tanstack/react-router";
import { Eye, EyeOff, ArrowRight, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { BrandLogo, ProductArt, Field } from "./shared";
import { toast } from "sonner";
export function DemoLogin() {
  const [show, setShow] = useState(false);
  const navigate = useNavigate();
  return (
    <div className="login-page">
      <section className="login-brand">
        <Link to="/" className="brand">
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
        <small>GPRW · Sri Lanka · Interactive prototype</small>
      </section>
      <section className="login-form-wrap">
        <form
          className="login-form"
          onSubmit={(e) => {
            e.preventDefault();
            toast.info("Opening the demo workspace. No real account is authenticated.");
            void navigate({ to: "/" });
          }}
        >
          <h1>Welcome back</h1>
          <p>Sign in to your Gamage ERP demo workspace.</p>
          <Field label="Email address">
            <input type="email" name="email" placeholder="you@company.com" required />
          </Field>
          <Field label="Password">
            <div className="password-field">
              <input
                type={show ? "text" : "password"}
                name="password"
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
          <div className="login-meta">
            <label>
              <input type="checkbox" />
              Remember me
            </label>
            <Button
              variant="link"
              size="sm"
              type="button"
              onClick={() =>
                toast.info(
                  "This is a demo workspace. No password recovery email is sent; use Demo login.",
                )
              }
            >
              Forgot password?
            </Button>
          </div>
          <Button type="submit">
            Sign in to demo
            <ArrowRight />
          </Button>
          <div className="login-divider">or explore the prototype</div>
          <Button
            className="login-demo"
            variant="outline"
            type="button"
            onClick={() => void navigate({ to: "/" })}
          >
            <ShieldCheck />
            Demo login
            <ArrowRight />
          </Button>
          <small>
            Fictional data only. No real account or password is required.
            <br />
            Do not enter real credentials.
          </small>
        </form>
      </section>
    </div>
  );
}
