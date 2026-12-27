import { Title } from "@/components/shell";
export default function Terms() {
  return (
    <article className="section wrap prose">
      <Title tag="Information">Terms and Conditions</Title>
      <p>The public preview sends no requests and reserves no appointments.</p>
      <p>
        In live mode, submitting an appointment reserves a preferred time for
        review. Please wait for the workshop to confirm before travelling. For
        changes or cancellations, <a href="/contact/">contact the workshop</a>{" "}
        with your reference.
      </p>
      <p>
        Quotation requests are free of any commitment to proceed. Prices depend
        on inspection, parts and labour. Completing a form does not authorise
        repairs.
      </p>
      <p>
        Vehicle illustrations and demonstration projects are illustrative. Demo
        requests remain on your device and do not create real appointments or
        service obligations.
      </p>
    </article>
  );
}
