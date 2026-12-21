import { getReplyToHeader } from "@calcom/lib/getReplyToHeader";

import renderEmail from "../src/renderEmail";
import AttendeeScheduledEmail from "./attendee-scheduled-email";

export default class AttendeeReminderEmail extends AttendeeScheduledEmail {
  protected async getNodeMailerPayload(): Promise<Record<string, unknown>> {
    const subject = `${this.t("reminder")}: ${this.calEvent.title}`;

    // No icalEvent: the confirmation already sent the invite, and a second one would duplicate it.
    return {
      to: `${this.attendee.name} <${this.attendee.email}>`,
      from: `${this.calEvent.organizer.name} <${this.getMailerOptions().from}>`,
      ...getReplyToHeader(
        this.calEvent,
        this.calEvent.attendees.filter(({ email }) => email !== this.attendee.email).map(({ email }) => email)
      ),
      subject,
      html: await renderEmail("AttendeeScheduledEmail", {
        calEvent: this.calEvent,
        attendee: this.attendee,
        title: "reminder",
        subtitle: this.t("email_reminder_upcoming_event_notice"),
        headerType: "calendarCircle",
        subject,
      }),
      text: this.getTextBody("reminder", "email_reminder_upcoming_event_notice"),
    };
  }
}
