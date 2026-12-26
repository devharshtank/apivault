"use client";

import { useRef } from "react";
import Image from "next/image";
import Link from "next/link";
import { Braces, Gauge, History, Keyboard, Lock, Variable } from "lucide-react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { DrawSVGPlugin } from "gsap/DrawSVGPlugin";
import { SplitText } from "gsap/SplitText";
import { useGSAP } from "@gsap/react";
import { Sunmark, Wordmark } from "@/components/brand/sunmark";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/features/auth/auth-context";
import { GA_ID, setConsent } from "@/lib/analytics";
import { cn } from "@/lib/utils";

gsap.registerPlugin(useGSAP, ScrollTrigger, DrawSVGPlugin, SplitText);

interface Step {
  title: string;
  body: string;
}

// Only features the app has today, in the order a request travels.
const STEPS: Step[] = [
  {
    title: "Build it",
    body: "Choose GET, POST, PUT, PATCH or DELETE. Add query parameters, headers, and a JSON, text or form body.",
  },
  {
    title: "Send it",
    body: "The response comes back with its status, duration and size, plus headers, cookies and formatted JSON.",
  },
  {
    title: "Keep it",
    body: "Save requests into collections and open them again from the sidebar.",
  },
  {
    title: "Point it anywhere",
    body: "Write {{base_url}} once. Switch environments and every request follows.",
  },
  {
    title: "Look back",
    body: "Each request you send is recorded in history. Secret values are redacted there.",
  },
];

interface Capability {
  title: string;
  body: string;
  icon: typeof Braces;
}

// Each entry matches something the app does today.
const CAPABILITIES: Capability[] = [
  {
    title: "Read JSON properly",
    body: "Switch between pretty and raw, fold objects and arrays, search inside a response and copy it.",
    icon: Braces,
  },
  {
    title: "See timing at a glance",
    body: "Status, time and size sit above every response, with a small chart of your recent response times.",
    icon: Gauge,
  },
  {
    title: "Stay on the keyboard",
    body: "Send with Cmd+Enter, save with Cmd+S and toggle the sidebar with Cmd+B.",
    icon: Keyboard,
  },
  {
    title: "Variables everywhere",
    body: "Use {{variable}} in the URL, headers, parameters and body. Values are read from the active environment.",
    icon: Variable,
  },
  {
    title: "History you can search",
    body: "Search past requests, filter them by status, send one again, or clear the list.",
    icon: History,
  },
  {
    title: "Private to your account",
    body: "Collections, environments and history belong to the account that created them. Nobody else sees them.",
    icon: Lock,
  },
];

// Numbers come straight from the backend limits.
const LIMITS = [
  { value: 1, unit: "MB", label: "Largest request body" },
  { value: 5, unit: "MB", label: "Largest response read" },
  { value: 5, unit: "", label: "Redirects followed at most" },
  { value: 30, unit: "s", label: "Total time per request" },
] as const;

const SAFEGUARDS = [
  {
    title: "Public addresses only",
    body: "Each hostname is resolved once, and the request goes out only if every address is public. Loopback, private and cloud metadata addresses are refused.",
  },
  {
    title: "No credentials in URLs",
    body: "Only http and https are allowed, and a username or password inside the URL is rejected. Put secrets in a header instead.",
  },
  {
    title: "Secrets stay out of history",
    body: "Query values and headers with names like token, password or api_key are redacted before a request is stored.",
  },
] as const;

const SHOT_NOTES = [
  { title: "Collections", body: "Group saved requests and open them from the sidebar." },
  { title: "Request", body: "Method, a URL with {{variables}}, params, headers and body." },
  { title: "Response", body: "Status, time and size on top. Body, headers and cookies below." },
] as const;

const METHODS = ["GET", "POST", "PUT", "PATCH", "DELETE"] as const;

const goldButton =
  "btn-fill h-12 bg-highlight px-6 text-base font-semibold text-chrome hover:bg-highlight focus-visible:ring-highlight/60";

export function LandingPage() {
  const root = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const scroller = root.current;
      if (!scroller) return;
      const q = gsap.utils.selector(scroller);
      const st = (vars: ScrollTrigger.Vars): ScrollTrigger.Vars => ({ scroller, ...vars });

      let cancelled = false;
      void document.fonts.ready.then(() => {
        if (!cancelled) ScrollTrigger.refresh();
      });

      const mm = gsap.matchMedia(scroller);

      // Motion allowed: preloader, hero, marquee, statement, steps, header, footer.
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        // 1. One orchestrated opening: a counter and a wheel, a curtain, then the hero.
        scroller.classList.add("is-loading");
        // Failsafe: the overlay can never outlive a broken animation.
        const failsafe = window.setTimeout(() => scroller.classList.remove("is-loading"), 6000);
        const counter = { value: 0 };
        const countEl = q(".preloader-count")[0];
        const heroSplit = SplitText.create(q(".hero-line-inner"), { type: "words,chars" });

        const opening = gsap.timeline({ defaults: { ease: "power3.out" } });
        opening
          .from(".preloader-wheel .sun-rim", { drawSVG: "0%", duration: 1.3, ease: "power2.inOut" }, 0)
          .from(
            ".preloader-wheel .sun-spokes line",
            { drawSVG: "0%", duration: 0.6, stagger: 0.05, ease: "power2.out" },
            0.4,
          )
          .from(
            ".preloader-wheel .sun-rays line",
            { opacity: 0, svgOrigin: "32 32", scale: 0.6, duration: 0.5, stagger: 0.03 },
            0.8,
          )
          .to(
            counter,
            {
              value: 100,
              duration: 1.7,
              ease: "power2.inOut",
              onUpdate: () => {
                if (countEl) countEl.textContent = String(Math.round(counter.value));
              },
            },
            0,
          )
          .to(".preloader", { clipPath: "inset(0 0 100% 0)", duration: 0.9, ease: "power4.inOut" }, 2)
          .add(() => scroller.classList.remove("is-loading"))
          .from(".hero-wheel .sun-rim", { drawSVG: "0%", duration: 1.4, ease: "power2.inOut" }, "-=0.5")
          .from(
            ".hero-wheel .sun-spokes line",
            { drawSVG: "0%", duration: 0.7, stagger: 0.06, ease: "power2.out" },
            "<0.3",
          )
          .from(
            ".hero-wheel .sun-rays line",
            { opacity: 0, svgOrigin: "32 32", scale: 0.6, duration: 0.6, stagger: 0.03 },
            "<0.3",
          )
          .from(".hero-wheel .sun-hub", { scale: 0, svgOrigin: "32 32", duration: 0.8 }, "<")
          .from(
            heroSplit.chars,
            { yPercent: 115, rotate: 5, transformOrigin: "0% 100%", duration: 1.1, stagger: 0.035, ease: "power4.out" },
            "<-0.5",
          )
          .from(".hero-rise", { autoAlpha: 0, y: 16, duration: 0.8, stagger: 0.1 }, "-=0.7");

        // 2. Scroll-driven, created top to bottom.
        gsap.to(".hero-wheel", {
          rotation: 80,
          ease: "none",
          scrollTrigger: st({ trigger: ".hero", start: "top top", end: "bottom top", scrub: true }),
        });

        // The method marquee. It speeds up with scroll velocity and follows the scroll direction.
        const loop = gsap.to(".marquee-track", { xPercent: -50, ease: "none", duration: 26, repeat: -1 });
        const setScale = gsap.quickTo(loop, "timeScale", { duration: 0.5, ease: "power2.out" });
        let direction = 1;
        const settle = gsap.delayedCall(0.15, () => setScale(direction)).pause();
        ScrollTrigger.create(
          st({
            start: 0,
            end: "max",
            onUpdate: (self) => {
              direction = self.direction;
              setScale(direction * (1 + gsap.utils.clamp(0, 8, Math.abs(self.getVelocity()) / 400)));
              settle.restart(true);
            },
          }),
        );
        ScrollTrigger.create(
          st({
            trigger: ".marquee",
            start: "top bottom",
            end: "bottom top",
            onToggle: (self) => (self.isActive ? loop.resume() : loop.pause()),
          }),
        );

        // The product frame tips up into place as it arrives.
        gsap.fromTo(
          ".shot-frame",
          { rotateX: 14, scale: 0.9, transformPerspective: 1400, transformOrigin: "50% 100%" },
          {
            rotateX: 0,
            scale: 1,
            ease: "none",
            scrollTrigger: st({ trigger: ".shot", start: "top 85%", end: "top 20%", scrub: true }),
          },
        );

        // The statement lights up word by word.
        const statementSplit = SplitText.create(q(".statement-text"), { type: "words" });
        gsap.fromTo(
          statementSplit.words,
          { opacity: 0.14 },
          {
            opacity: 1,
            ease: "none",
            stagger: 0.12,
            scrollTrigger: st({ trigger: ".statement", start: "top 65%", end: "bottom 65%", scrub: true }),
          },
        );

        // The road under the steps is drawn as they scroll past.
        gsap.fromTo(
          ".steps-fill",
          { scaleX: 0 },
          {
            scaleX: 1,
            ease: "none",
            scrollTrigger: st({ trigger: ".steps", start: "top 75%", end: "bottom 70%", scrub: 0.5 }),
          },
        );

        // The limits count up once when they come into view.
        q<HTMLElement>(".stat-value").forEach((el) => {
          const target = Number(el.dataset.value);
          const counter = { value: 0 };
          el.textContent = "0";
          gsap.to(counter, {
            value: target,
            duration: 1.4,
            ease: "power3.out",
            onUpdate: () => {
              el.textContent = String(Math.round(counter.value));
            },
            scrollTrigger: st({ trigger: el, start: "top 90%", once: true }),
          });
        });

        // The closing wordmark rises into view.
        const footerSplit = SplitText.create(q(".footer-word"), { type: "chars" });
        gsap.from(footerSplit.chars, {
          yPercent: 100,
          duration: 1,
          stagger: 0.06,
          ease: "power4.out",
          scrollTrigger: st({ trigger: ".footer-word", start: "top 95%", once: true }),
        });

        // The header leaves on the way down and returns on the way up.
        const header = q(".landing-header")[0];
        let hidden = false;
        ScrollTrigger.create(
          st({
            start: 0,
            end: "max",
            onUpdate: (self) => {
              const hide = self.direction === 1 && self.scroll() > 160;
              if (hide === hidden) return;
              hidden = hide;
              gsap.to(header, { yPercent: hide ? -100 : 0, duration: 0.4, ease: "power3.out", overwrite: true });
            },
          }),
        );

        return () => {
          window.clearTimeout(failsafe);
          scroller.classList.remove("is-loading");
        };
      });

      return () => {
        cancelled = true;
        mm.revert();
      };
    },
    { scope: root },
  );

  return (
    <div
      ref={root}
      className="landing fixed inset-0 overflow-x-hidden overflow-y-auto bg-chrome text-chrome-foreground [--ring:var(--highlight)]"
    >
      <Preloader />
      <LandingHeader />
      <main>
        <Hero />
        <Marquee />
        <ProductShot />
        <Statement />
        <Steps />
        <Capabilities />
        <Safeguards />
        <Invitation />
      </main>
      <SiteFooter onTop={() => root.current?.scrollTo({ top: 0, behavior: "smooth" })} />
    </div>
  );
}

function Preloader() {
  return (
    <div aria-hidden className="preloader">
      <Sunmark className="preloader-wheel size-24 text-highlight" strokeScale={0.8} />
      <p className="preloader-count font-display text-[clamp(6rem,18vw,15rem)] leading-none">
        0
      </p>
    </div>
  );
}

/** `compact` fits the header on phones: a smaller button, and no "Sign in" (the hero has it). */
function AuthLinks({
  tone = "dark",
  compact = false,
}: {
  tone?: "dark" | "light";
  compact?: boolean;
}) {
  const { status } = useAuth();
  const primaryButton = cn(goldButton, compact && "max-sm:h-10 max-sm:px-3 max-sm:text-sm");
  if (status === "authenticated") {
    return (
      <Button asChild className={primaryButton}>
        <Link href="/workspace">Open workspace</Link>
      </Button>
    );
  }
  return (
    <>
      <Button
        asChild
        variant="ghost"
        className={cn(
          "h-12 px-4 text-base",
          tone === "dark"
            ? "text-chrome-foreground hover:bg-white/10 hover:text-chrome-foreground"
            : "text-foreground hover:bg-primary-soft hover:text-foreground",
          compact && "max-sm:hidden",
        )}
      >
        <Link href="/login">Sign in</Link>
      </Button>
      <Button asChild className={primaryButton}>
        <Link href="/register">Create account</Link>
      </Button>
    </>
  );
}

function LandingHeader() {
  return (
    <header className="landing-header sticky top-0 z-40 flex h-16 items-center gap-3 border-b border-white/10 bg-chrome px-6 sm:gap-6 md:px-12">
      <Link
        href="/"
        aria-label="PUSHAN home"
        className="rounded-sm outline-none focus-visible:ring-2 focus-visible:ring-highlight"
      >
        <Wordmark className="text-2xl sm:text-[28px]" markClassName="size-7 sm:size-8" />
      </Link>
      <nav aria-label="Page sections" className="ml-6 hidden items-center gap-6 text-sm md:flex">
        <a className="text-chrome-muted hover:text-chrome-foreground" href="#how">
          How it works
        </a>
      </nav>
      <div className="ml-auto flex items-center gap-1">
        <AuthLinks compact />
      </div>
    </header>
  );
}

function Hero() {
  return (
    <section className="hero starfield relative isolate flex min-h-[calc(100svh-4rem)] flex-col justify-between overflow-hidden bg-chrome px-6 pt-10 pb-10 md:px-12">
      <div
        aria-hidden
        className="pointer-events-none absolute top-[4%] right-[-22vw] -z-10 aspect-square w-[min(90vw,64rem)] text-highlight/60"
      >
        <Sunmark className="hero-wheel size-full" strokeScale={0.12} />
      </div>

      <div className="hero-rise flex items-center justify-between text-sm text-chrome-muted">
        <p>An API client for developers</p>
        <p className="flex items-center gap-3">
          Scroll <span aria-hidden className="scroll-cue" />
        </p>
      </div>

      <h1 className="font-display text-[clamp(4.5rem,17.5vw,19rem)] leading-[0.84] tracking-[-0.03em]">
        <span className="block overflow-hidden pb-[0.18em] -mb-[0.1em]">
          <span className="hero-line-inner block">Navigate</span>
        </span>
        <span className="block overflow-hidden pb-[0.18em] -mb-[0.1em]">
          <span className="hero-line-inner block">every API.</span>
        </span>
      </h1>

      <div className="flex flex-wrap items-end justify-between gap-6">
        <div className="hero-rise ml-auto flex items-center gap-2">
          <AuthLinks />
        </div>
      </div>
    </section>
  );
}

function Marquee() {
  return (
    <section aria-hidden className="marquee overflow-hidden border-y border-white/10 bg-chrome py-6 text-chrome-foreground md:py-8">
      <div className="marquee-track flex w-max">
        {[0, 1].map((copy) => (
          <ul key={copy} className="flex shrink-0 items-center">
            {METHODS.map((method, index) => (
              <li
                key={method}
                className="flex items-center font-display text-[clamp(4rem,12vw,11rem)] leading-none"
              >
                <span className={index % 2 === 1 ? "text-outline" : undefined}>{method}</span>
                <Sunmark className="mx-[0.35em] size-[0.55em] text-highlight" />
              </li>
            ))}
          </ul>
        ))}
      </div>
    </section>
  );
}

function ProductShot() {
  return (
    <section className="shot bg-background px-6 py-24 text-foreground md:px-12 md:py-36">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-3xl font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.02em]">
          The whole job on one screen.
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-muted-foreground">
          This is the real workspace: a saved request sent against a Production environment, with
          the response beside it.
        </p>

        <div className="mt-14 [perspective:1400px]">
          <div className="shot-frame overflow-hidden rounded-2xl border border-chrome/15 bg-chrome shadow-[0_50px_120px_-40px_rgba(27,26,48,0.6)]">
            <Image
              src="/landing/workspace-dawn.png"
              alt="The PUSHAN workspace. A collections sidebar on the left, a GET request to the base_url variable in the middle, and a 200 OK JSON response on the right."
              width={2400}
              height={1500}
              sizes="(min-width: 1152px) 1100px, 100vw"
              className="h-auto w-full"
            />
          </div>
        </div>

        <dl className="mt-12 grid gap-8 md:grid-cols-3">
          {SHOT_NOTES.map((note) => (
            <div key={note.title} className="border-t border-border-strong pt-4">
              <dt className="font-display text-3xl leading-none">{note.title}</dt>
              <dd className="mt-3 max-w-xs text-base leading-relaxed text-muted-foreground">
                {note.body}
              </dd>
            </div>
          ))}
        </dl>
      </div>
    </section>
  );
}

function Statement() {
  return (
    <section className="statement bg-surface px-6 py-28 text-foreground md:px-12 md:py-44">
      <p className="statement-text max-w-6xl font-display text-[clamp(2.25rem,6.2vw,5.75rem)] leading-[1.02]">
        PUSHAN is an API client for people who send a lot of requests. Build one, send it, read what
        came back, and keep the route for next time.
      </p>
    </section>
  );
}

function Steps() {
  return (
    <section
      id="how"
      aria-label="How it works"
      className="steps starfield relative z-10 bg-chrome px-6 py-28 text-chrome-foreground md:px-12 md:py-40"
    >
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-4xl font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.02em]">
          Follow a request from first draft to saved route.
        </h2>

        <div className="relative mt-16">
          <div aria-hidden className="absolute inset-x-0 top-0 h-px bg-white/20">
            <div className="steps-fill h-full origin-left bg-highlight" />
          </div>
          <ol className="grid gap-12 pt-10 sm:grid-cols-2 lg:grid-cols-5 lg:gap-0">
            {STEPS.map((step, index) => (
              <li key={step.title} className="lg:border-l lg:border-white/15 lg:px-6 lg:first:border-l-0 lg:first:pl-0">
                <p className="font-display text-5xl leading-none text-highlight">
                  {String(index + 1).padStart(2, "0")}
                </p>
                <h3 className="mt-6 font-display text-4xl leading-none">{step.title}</h3>
                <p className="mt-3 max-w-xs text-base leading-relaxed text-chrome-muted">
                  {step.body}
                </p>
              </li>
            ))}
          </ol>
        </div>
      </div>
    </section>
  );
}

function Capabilities() {
  return (
    <section className="relative z-10 bg-background px-6 py-28 text-foreground md:px-12 md:py-40">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-3xl font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.02em]">
          Small tool. The details are covered.
        </h2>
        <ul className="mt-16 border-t border-border-strong">
          {CAPABILITIES.map(({ title, body, icon: Icon }) => (
            <li
              key={title}
              className="group grid items-baseline gap-3 border-b border-border-strong py-8 md:grid-cols-12 md:gap-8 md:py-10"
            >
              <h3 className="flex items-center gap-4 font-display text-[clamp(2rem,4vw,3.5rem)] leading-none transition-transform duration-300 group-hover:translate-x-3 md:col-span-6">
                <Icon
                  className="size-6 shrink-0 text-primary transition-colors group-hover:text-gold-deep"
                  aria-hidden
                />
                {title}
              </h3>
              <p className="max-w-lg text-lg leading-relaxed text-muted-foreground md:col-span-6">
                {body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Safeguards() {
  return (
    <section className="starfield relative z-10 bg-chrome px-6 py-28 text-chrome-foreground md:px-12 md:py-40">
      <div className="mx-auto max-w-6xl">
        <h2 className="max-w-4xl font-display text-[clamp(2.5rem,6vw,5.5rem)] leading-[0.98] tracking-[-0.02em]">
          Requests leave from a server that checks every address.
        </h2>
        <p className="mt-6 max-w-xl text-lg leading-relaxed text-chrome-muted">
          PUSHAN sends your requests from its backend, so it guards where they can go and how much
          they can carry.
        </p>

        <dl className="mt-16 grid grid-cols-2 gap-x-6 gap-y-12 lg:grid-cols-4">
          {LIMITS.map((limit) => (
            <div key={limit.label} className="flex flex-col-reverse justify-end border-t border-white/20 pt-5">
              <dt className="mt-3 text-sm text-chrome-muted">{limit.label}</dt>
              <dd className="font-display text-[clamp(3.5rem,8vw,7rem)] leading-none text-highlight">
                <span className="stat-value" data-value={limit.value}>
                  {limit.value}
                </span>
                {limit.unit ? <span className="ml-1 text-[0.5em]">{limit.unit}</span> : null}
              </dd>
            </div>
          ))}
        </dl>

        <ul className="mt-20 grid gap-10 md:grid-cols-3">
          {SAFEGUARDS.map((item) => (
            <li key={item.title}>
              <h3 className="font-display text-3xl leading-none">{item.title}</h3>
              <p className="mt-3 max-w-sm text-base leading-relaxed text-chrome-muted">
                {item.body}
              </p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Invitation() {
  const { status } = useAuth();
  const signedIn = status === "authenticated";
  return (
    <section className="relative z-10 bg-surface px-6 py-28 text-foreground md:px-12 md:py-44">
      <h2 className="font-display text-[clamp(3.5rem,13vw,13rem)] leading-[0.86] tracking-[-0.02em]">
        Send your
        <br />
        first request.
      </h2>
      <div className="mt-12 flex flex-wrap gap-3">
        {signedIn ? (
          <Button asChild className="btn-fill h-14 bg-chrome px-8 text-lg text-chrome-foreground hover:bg-chrome [--fill:var(--highlight)] hover:text-chrome">
            <Link href="/workspace">Open workspace</Link>
          </Button>
        ) : (
          <>
            <Button asChild className="btn-fill h-14 bg-chrome px-8 text-lg text-chrome-foreground hover:bg-chrome [--fill:var(--highlight)] hover:text-chrome">
              <Link href="/register">Create account</Link>
            </Button>
            <Button
              asChild
              variant="ghost"
              className="h-14 px-6 text-lg text-foreground hover:bg-primary-soft hover:text-foreground"
            >
              <Link href="/login">Sign in</Link>
            </Button>
          </>
        )}
      </div>
    </section>
  );
}

const footerButton =
  "rounded-sm text-chrome-foreground underline-offset-4 outline-none hover:underline focus-visible:ring-2 focus-visible:ring-highlight";

function SiteFooter({ onTop }: { onTop: () => void }) {
  return (
    <footer className="starfield relative z-10 overflow-hidden bg-chrome px-6 pt-10 md:px-12">
      <div className="flex flex-wrap items-center justify-between gap-4 text-sm text-chrome-muted">
        <p>Navigate every API.</p>
        <div className="flex items-center gap-6">
          {GA_ID ? (
            <button type="button" onClick={() => setConsent(null)} className={footerButton}>
              Cookie settings
            </button>
          ) : null}
          <button type="button" onClick={onTop} className={footerButton}>
            Back to top
          </button>
        </div>
      </div>
      <div className="overflow-hidden pt-6 pb-[0.04em]">
        <p
          aria-hidden
          className="footer-word select-none text-center font-display text-[21.5vw] leading-[0.82] whitespace-nowrap text-highlight"
        >
          PUSHAN
        </p>
      </div>
    </footer>
  );
}
