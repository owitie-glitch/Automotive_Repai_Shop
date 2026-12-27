"use client";
import { createContext, useContext, useState, useEffect } from "react";
import { usePathname } from "next/navigation";
import {
  CalendarDays,
  Menu,
  X,
  MessageCircle,
  Phone,
  Clock,
  Mail,
  MapPin,
} from "lucide-react";
import { MotionConfig, motion } from "framer-motion";
import { demo, preview, defaults, settings } from "@/lib/store";
import { Settings, message } from "@/lib/model";
const Context = createContext({
  config: defaults,
  change: (s: Settings) => {},
  ready: false,
});
export const useSite = () => useContext(Context);
const links = [
  ["Home", "/"],
  ["About Us", "/about/"],
  ["Our Services", "/services/"],
  ["Our Work", "/work/"],
  ["Contact Us", "/contact/"],
];
export function Logo() {
  const {
    config: { info },
  } = useSite();
  return (
    <a className="brand" href="/" aria-label={info.name + " home"}>
      <svg width="54" height="40" viewBox="0 0 60 44" aria-hidden>
        <path
          fill="currentColor"
          d="M0 42 31 2h11l17 40H45L34 15 14 42zm21 0 12-16 6 16z"
        />
      </svg>
      {info.name === "Apex Autoworks" ? (
        <span>
          APEX<small>AUTOWORKS</small>
        </span>
      ) : (
        <b>{info.name}</b>
      )}
    </a>
  );
}
export function Book({ slug = "", label = "Book a Service" }) {
  return (
    <a className="btn" href={"/book/" + (slug ? "?service=" + slug : "")}>
      <CalendarDays size={18} />
      {label}
    </a>
  );
}
export function Tag({ children }: { children: React.ReactNode }) {
  return (
    <div className="tag">
      <i />
      {children}
    </div>
  );
}
export function Title({
  tag,
  primary = false,
  children,
}: {
  tag: string;
  primary?: boolean;
  children: React.ReactNode;
}) {
  const Heading = primary ? "h1" : "h2";
  return (
    <motion.div
      initial={{ y: 14 }}
      whileInView={{ y: 0 }}
      viewport={{ once: true }}
      transition={{ duration: 0.55 }}
    >
      <Tag>{tag}</Tag>
      <Heading>
        {children}
        <em>.</em>
      </Heading>
    </motion.div>
  );
}
export function Details() {
  const {
    config: { info: i },
  } = useSite();
  return (
    <div className="details">
      {i.address && (
        <span>
          <MapPin />
          {i.address}
        </span>
      )}
      {i.hours && (
        <span>
          <Clock />
          {i.hours}
        </span>
      )}
      {i.phone && (
        <a href={"tel:" + i.phone}>
          <Phone />
          {i.phone}
        </a>
      )}
      {i.email && (
        <a href={"mailto:" + i.email}>
          <Mail />
          {i.email}
        </a>
      )}
      {i.whatsapp && (
        <a href={"https://wa.me/" + i.whatsapp.replace(/\D/g, "")}>
          <MessageCircle />
          WhatsApp
        </a>
      )}
    </div>
  );
}
function Header() {
  const path = usePathname();
  const [open, toggle] = useState(false);
  const active = path === "/" ? "/" : "/" + path.split("/")[1] + "/";
  return (
    <header onKeyDown={(e) => e.key === "Escape" && toggle(false)}>
      <div
        className="wrap bar"
        onClick={(e) => {
          if ((e.target as Element).closest("a")) toggle(false);
        }}
      >
        <Logo />
        <nav aria-label="Main" className={open ? "open" : ""}>
          {links.map(([label, href]) => (
            <a
              key={href}
              href={href}
              aria-current={active === href ? "page" : undefined}
            >
              {label}
            </a>
          ))}
        </nav>
        <Book />
        <button
          className="hamburger"
          onClick={() => toggle(!open)}
          aria-expanded={open}
          aria-label="Toggle navigation"
        >
          {open ? <X /> : <Menu />}
        </button>
      </div>
    </header>
  );
}
function Footer() {
  const {
    config: { info: i },
  } = useSite();
  return (
    <>
      <footer>
        <div className="wrap">
          <div className="footergrid">
            <div>
              <Logo />
              {(demo || preview) && (
                <small className="block mt-5">Demonstration workshop</small>
              )}
            </div>
            <div>
              <b>Explore</b>
              {links.map(([label, href]) => (
                <a key={href} href={href}>
                  {label}
                </a>
              ))}
            </div>
            <div>
              <b>Contact</b>
              <Details />
              <a href="/contact/">Send a message</a>
              {i.instagram && <a href={i.instagram}>Instagram</a>}
              {i.facebook && <a href={i.facebook}>Facebook</a>}
            </div>
            <div>
              <b>Workshop</b>
              <a href="/book/">Book a Service</a>
              <a href="/quote/">Request a Quotation</a>
              <a href="/admin/">Staff sign in</a>
            </div>
          </div>
          <div className="legal">
            <span>
              © {new Date().getFullYear()} {i.name}
            </span>
            <span>
              Website built by <b>OwitieLabs</b>
            </span>
            <a href="/privacy/">Privacy Policy</a>
            <a href="/terms/">Terms and Conditions</a>
          </div>
        </div>
      </footer>
      {i.whatsapp && (
        <a
          className="whatsapp"
          href={"https://wa.me/" + i.whatsapp.replace(/\D/g, "")}
          aria-label="Chat on WhatsApp"
        >
          <MessageCircle />
        </a>
      )}
    </>
  );
}
export function Shell({
  children,
  workshop,
}: {
  children: React.ReactNode;
  workshop?: Settings;
}) {
  const [config, change] = useState(workshop ?? defaults),
    [ready, start] = useState(false),
    [error, fail] = useState("");
  const admin = usePathname().startsWith("/admin");
  useEffect(() => {
    if (workshop) {
      start(true);
      return;
    }
    settings()
      .then((s) => {
        change(s);
        start(true);
      })
      .catch((e) => fail(message(e)));
  }, [workshop]);
  const { info } = config;
  return (
    <Context.Provider value={{ config, change, ready }}>
      <MotionConfig reducedMotion="user">
        {!admin && (
          <>
            <a href="#main" className="skip">
              Skip to content
            </a>
            <Header />
          </>
        )}
        {error && (
          <div className="error" role="alert">
            {error}
          </div>
        )}
        <main id="main">{children}</main>
        {!admin && <Footer />}
        {!demo && info.address && (
          <script
            type="application/ld+json"
            dangerouslySetInnerHTML={{
              __html: JSON.stringify({
                "@context": "https://schema.org",
                "@type": "AutoRepair",
                name: info.name,
                address: info.address,
                telephone: info.phone || undefined,
                email: info.email || undefined,
                url: process.env.NEXT_PUBLIC_SITE_URL,
                sameAs: [info.google, info.instagram, info.facebook].filter(
                  Boolean,
                ),
              }).replace(/</g, "\\u003c"),
            }}
          />
        )}
      </MotionConfig>
    </Context.Provider>
  );
}
