"use client";
import { useState } from "react";
import {
  motion,
  useScroll,
  useTransform,
  useReducedMotion,
} from "framer-motion";
import {
  ChevronLeft,
  ChevronRight,
  CalendarCheck,
  ShieldCheck,
  Camera,
} from "lucide-react";
import { Tag, Book, useSite } from "@/components/shell";
import { Portfolio, Reviews } from "@/components/work";
import { Services, Vehicle } from "@/components/services";
import { About } from "@/components/about";
import { Contact } from "@/components/contact";
import { Schedule } from "@/components/schedule";
const slides = [
  ["hero", "Graphite sports car in a dark workshop"],
  ["motor", "Precision machined pistons"],
  ["workshop", "Technician inspecting an engine"],
];
function Hero() {
  const [index, slide] = useState(0);
  const {
    config: { indicators },
  } = useSite();
  const { scrollY } = useScroll(),
    y = useTransform(scrollY, [0, 900], [0, 50]),
    reduce = useReducedMotion();
  const items = indicators.length
    ? indicators
    : ["Online Booking", "Photo Uploads", "No Booking Fee"];
  return (
    <section className="hero" id="home">
      <motion.picture
        style={{ y: reduce ? 0 : y }}
        key={index}
        initial={false}
        className="heroimage"
      >
        {index === 0 && (
          <source media="(max-width:720px)" srcSet="/images/mobile.webp" />
        )}
        <img
          fetchPriority="high"
          src={"/images/" + slides[index][0] + ".webp"}
          alt={slides[index][1]}
        />
      </motion.picture>
      <div className="wrap heroInner">
        <div className="copy">
          <Tag>Automotive Repair &amp; Service</Tag>
          <h1>
            Precision Repairs.
            <br />
            Exceptional
            <br />
            <em>Performance.</em>
          </h1>
          <p>
            Expert automotive care, advanced diagnostics and dependable repairs
            to keep you moving with confidence.
          </p>
          <div className="actions">
            <Book />
            <a href="#services" className="btn outline">
              Explore Our Services
            </a>
          </div>
        </div>
        <div className="heroBottom">
          <div className="proof">
            {items.map((title, i) => {
              const Icon = indicators.length
                ? ShieldCheck
                : [CalendarCheck, Camera, ShieldCheck][i];
              return (
                <span key={i}>
                  <Icon />
                  {title}
                </span>
              );
            })}
          </div>
          <div className="slider">
            <div className="segments">
              {slides.map(([name, alt], i) => (
                <button
                  key={name}
                  aria-label={"Show " + alt}
                  aria-pressed={i === index}
                  onClick={() => slide(i)}
                />
              ))}
            </div>
            <button
              className="round"
              aria-label="Previous image"
              onClick={() => slide((index + 2) % 3)}
            >
              <ChevronLeft />
            </button>
            <button
              className="round"
              aria-label="Next image"
              onClick={() => slide((index + 1) % 3)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}
export default function Home() {
  return (
    <>
      <Hero />
      <Services />
      <About />
      <Vehicle />
      <Portfolio />
      <Reviews />
      <Contact />
      <Schedule />
    </>
  );
}
