"use client";
import { ScanLine, Wrench, MessagesSquare } from "lucide-react";
import { Title } from "./shell";
export function About({ standalone = false }: { standalone?: boolean }) {
  return (
    <section id="about" className="stripe">
      <div className="wrap section">
        <div className="split">
          <img
            loading={standalone ? "eager" : "lazy"}
            className="aboutpic"
            src="/images/workshop.webp"
            alt="Technician working under the bonnet"
          />
          <div>
            <Title tag="About Us" primary={standalone}>
              Inside the workshop
            </Title>
            <p>
              From the first warning light to the final road test, our
              technicians pair hands-on inspection with modern diagnostic
              equipment.
            </p>
            <p>
              We walk you through the findings, explain the parts and labour
              required, and agree on a price with you before we start.
            </p>
            <a className="btn outline" href="/contact/">
              Contact Us
            </a>
          </div>
        </div>
        <h3 className="why">Why choose us</h3>
        <div className="advantages">
          {[
            [
              "Precise diagnosis",
              "Live data and mechanical checks help pinpoint the fault.",
            ],
            [
              "Quality parts",
              "Replacement parts are selected for your vehicle and its use.",
            ],
            [
              "Clear pricing",
              "Review the work and ask questions before you approve it.",
            ],
          ].map(([a, b], i) => {
            const Icon = [ScanLine, Wrench, MessagesSquare][i];
            return (
              <div key={a}>
                <Icon />
                <div>
                  <h3>{a}</h3>
                  <p>{b}</p>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
