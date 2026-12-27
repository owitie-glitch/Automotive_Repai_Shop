import { Title } from "@/components/shell";
export default function Privacy() {
  return (
    <article className="section wrap prose">
      <Title tag="Information">Privacy Policy</Title>
      <p>
        In the public preview, form details and photos stay in memory on this
        page. The site does not submit or save them. Use sample details only.
      </p>
      <p>
        In local demonstration mode, form data and photos are saved in this
        browser’s local database. Anyone using this browser profile can open the
        demo dashboard. Use sample information and clear site data to remove it.
      </p>
      <p>
        When connected to the workshop, the site stores your contact details,
        vehicle information, appointment preferences, messages and uploaded
        photos in Supabase. Workshop staff use them to respond, prepare
        estimates, schedule work, issue invoices and prepare workshop reports.
        Upload only photos you have permission to share.
      </p>
      <p>
        Staff sessions stay in memory until the page is reloaded or closed, the
        user signs out or the session expires. An embedded Google map, when
        displayed, connects to Google. Following social or WhatsApp links opens
        a third-party service.
      </p>
      <p>
        To ask about access, corrections, retention or deletion of your records,{" "}
        <a href="/contact/">contact the workshop</a> with your reference.
      </p>
    </article>
  );
}
