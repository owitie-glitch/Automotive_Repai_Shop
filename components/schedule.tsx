import { Book } from "./shell";
export function Schedule() {
  return (
    <section className="final">
      <img loading="lazy" src="/images/motor.webp" alt="" />
      <div className="wrap">
        <h2>Your car deserves better.</h2>
        <p>Let our technicians get you back on the road with confidence.</p>
        <Book label="Schedule Your Service" />
      </div>
    </section>
  );
}
