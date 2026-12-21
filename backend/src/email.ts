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

export async function sendVerificationEmail(to: string, token: string) {
  const verifyUrl = `${process.env.APP_URL ?? 'http://localhost:8080'}/verify-email?token=${token}`
  await transporter.sendMail({
    from: `"Room Booking" <${process.env.SMTP_USER}>`,
    to,
    subject: 'Подтвердите email',
    html: `<p>Здравствуйте!</p><p>Подтвердите ваш email, перейдя по ссылке: <a href="${verifyUrl}">${verifyUrl}</a></p>`,
  })
  console.log('Verification email sent to', to)
}