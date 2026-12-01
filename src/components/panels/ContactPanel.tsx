import { CONTACT_CHANNELS } from "../../data/contact";

function ContactPanel({ headingId = "contact-heading" }: { headingId?: string }) {
  return (
    <section className="contact-panel" aria-labelledby={headingId}>
      <h2 id={headingId}>Get in touch</h2>
      <p className="contact-tagline">
        Have a project, opportunity, or idea? Send a message
        and let's build something useful together.
      </p>

      <div className="contact-channels">
        {CONTACT_CHANNELS.map((channel) => (
          <a
            key={channel.id}
            href={channel.href}
            className="contact-channel"
            {...(channel.external
              ? { target: "_blank", rel: "noreferrer" }
              : {})}
          >
            <span className="channel-icon">{channel.icon}</span>
            <div>
              <span className="channel-label">{channel.label}</span>
              <span className="channel-value">{channel.value}</span>
            </div>
          </a>
        ))}
      </div>
    </section>
  );
}

export default ContactPanel;
