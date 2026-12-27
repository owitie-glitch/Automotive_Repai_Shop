"use client";
import { MapPin } from "lucide-react";
import { Title, Details, useSite } from "./shell";
import BookCall from "./book-call";
import Intake from "./intake";
export function Contact({ standalone = false }: { standalone?: boolean }) {
  const {
    config: { info },
  } = useSite();
  const address = encodeURIComponent(info.address);
  return (
    <section id="contact" className="section wrap split">
      <div>
        <Title tag="Contact Us" primary={standalone}>
          Talk to the workshop
        </Title>
        <p>
          Tell us what you’ve noticed or ask about your upcoming appointment.
        </p>
        <Details />
        {address && (
          <>
            <iframe
              title="Workshop location"
              loading="lazy"
              className="map"
              src={"https://www.google.com/maps?q=" + address + "&output=embed"}
            />
            <a
              className="textlink"
              href={
                "https://www.google.com/maps/dir/?api=1&destination=" + address
              }
            >
              <MapPin /> Get Directions
            </a>
          </>
        )}
        <div className="actions mt-6">
          <BookCall />
          <a href="/quote/" className="btn outline">
            Request a Quotation
          </a>
        </div>
      </div>
      <Intake kind="contact" />
    </section>
  );
}
