import nodemailer from 'nodemailer'

const transporter = nodemailer.createTransport({
  host: 'smtp.gmail.com',
  port: 465,
  secure: true,
  auth: {
    user: process.env.SMTP_USER ?? '',
    pass: process.env.SMTP_PASS ?? '',
  },
})

export async function sendVerificationCode(to: string, code: string) {
  await transporter.sendMail({
    from: `"Room Booking" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Код подтверждения регистрации',
    html: `<p>Здравствуйте!</p><p>Ваш код подтверждения: <b style="font-size:24px">${code}</b></p><p>Код действует 15 минут.</p>`,
  })
  console.log('Verification code sent to', to)
}