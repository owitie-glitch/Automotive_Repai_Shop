import { MessageCircle, Phone } from "lucide-react";
import BookCall from "./book-call";
import { useSite } from "./shell";

export default function RecoveryContact({
  showCallback = false,
}: {
  showCallback?: boolean;
}) {
  const {
    config: { info },
  } = useSite();
  const phone = info.phone.replace(/[^+0-9]/g, "");
  const whatsapp = info.whatsapp.replace(/\D/g, "");
  const text =
    "I need roadside assistance. My location is … My vehicle is … The problem is …";
  return (
    <aside className="recovery-contact" aria-label="Roadside assistance">
      <strong>Need urgent roadside help?</strong>
      <p>
        Online requests don’t dispatch a tow truck.{" "}
        {phone || whatsapp
          ? "Contact the workshop directly to check availability."
          : "Direct workshop contact is currently unavailable here."}
      </p>
      {(phone || whatsapp || showCallback) && (
        <div className="actions">
          {phone && (
            <a href={"tel:" + phone} className="textlink">
              <Phone size={17} />
              Call {info.phone}
            </a>
          )}
          {whatsapp && (
            <a
              className="textlink"
              href={
                "https://wa.me/" +
                whatsapp +
                "?text=" +
                encodeURIComponent(text)
              }
            >
              <MessageCircle size={17} />
              WhatsApp
            </a>
          )}
          {showCallback && <BookCall roadside />}
        </div>
      )}
    </aside>
  );
}
