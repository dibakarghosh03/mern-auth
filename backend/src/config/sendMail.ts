import { createTransport } from 'nodemailer';
import type SMTPTransport from 'nodemailer/lib/smtp-transport';

interface EmailProps {
    email: string;
    subject: string;
    html: string;
}

const sendMail = async ({email, subject, html}: EmailProps): Promise<boolean> => {
    const transport = createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT),
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    } as SMTPTransport.Options);

    try {
        const info = await transport.sendMail({
            from: "Dibakar",
            to: email,
            subject,
            html
        });

        if (info.rejected.length > 0) {
            return false;
        }

        return true;
    } catch (error) {
        return false;
    }
};

export default sendMail;