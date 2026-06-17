import { transporter } from "../config/mailer.js";

export const sendMail = async ({ to, subject, html }) => {
  try {
    await transporter.sendMail({
      from: `"Comic Store" <${process.env.EMAIL_USER}>`,
      to,
      subject,
      html,
    });
  } catch (error) {
    console.error("Send mail error:", error);
    throw error;
  }
};
