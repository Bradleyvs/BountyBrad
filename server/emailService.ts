import nodemailer from 'nodemailer';
import { randomBytes } from 'crypto';

interface EmailConfig {
  host: string;
  port: number;
  secure: boolean;
  auth: {
    user: string;
    pass: string;
  };
}

class EmailService {
  private transporter: nodemailer.Transporter;

  constructor() {
    // Configuration for different email providers
    // You'll need to set these environment variables
    const emailConfig: EmailConfig = {
      host: process.env.SMTP_HOST || 'smtp.gmail.com',
      port: parseInt(process.env.SMTP_PORT || '587'),
      secure: process.env.SMTP_SECURE === 'true', // true for 465, false for other ports
      auth: {
        user: process.env.SMTP_USER || '',
        pass: process.env.SMTP_PASSWORD || '',
      },
    };
    console.log("Email Config:", {
     emailConfig
    });
    this.transporter = nodemailer.createTransport(emailConfig);
  }

  async sendEmailVerification(email: string, fullName: string, verificationToken: string): Promise<void> {
    const baseUrl = process.env.BASE_URL || 'http://localhost:5000';
    const verificationUrl = `${baseUrl}/verify-email?token=${verificationToken}`;

    // Console log the verification link for customer demo
    console.log('🔗 VERIFICATION LINK FOR CUSTOMER:');
    console.log(verificationUrl);
    console.log('===============================');

    const mailOptions = {
      from: `"Bounty Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Verify Your Email Address - Bounty Portal',
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Email Verification</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 10px 10px 0 0;
            }
            .content {
              background: #f9f9f9;
              padding: 30px;
              border-radius: 0 0 10px 10px;
            }
            .button {
              display: inline-block;
              background: #667eea;
              color: white;
              padding: 15px 30px;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
              font-weight: bold;
            }
            .button:hover {
              background: #5a6fd8;
            }
            .footer {
              text-align: center;
              margin-top: 30px;
              padding-top: 20px;
              border-top: 1px solid #ddd;
              color: #666;
              font-size: 14px;
            }
            .highlight {
              background-color: #e7f3ff;
              padding: 15px;
              border-left: 4px solid #667eea;
              margin: 20px 0;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>Welcome to Bounty Portal!</h1>
            <p>Please verify your email address to get started</p>
          </div>
          
          <div class="content">
            <p>Hi ${fullName},</p>
            
            <p>Thank you for registering with Bounty Portal! We're excited to have you join our platform where you can earn substantial commissions by referring high-value business opportunities.</p>
            
            <div class="highlight">
              <p><strong>To complete your registration, please verify your email address by clicking the button below:</strong></p>
            </div>
            
            <div style="text-align: center;">
              <a href="${verificationUrl}" class="button">Verify Email Address</a>
            </div>
            
            <p>If the button doesn't work, you can also copy and paste this link into your browser:</p>
            <p style="word-break: break-all; background: #f5f5f5; padding: 10px; border-radius: 5px;">${verificationUrl}</p>
            
            <p><strong>This verification link will expire in 24 hours.</strong></p>
            
            <div class="highlight">
              <h3>What's Next?</h3>
              <p>Once you verify your email, you'll be able to:</p>
              <ul>
                <li>Access your dashboard</li>
                <li>Submit high-value business leads</li>
                <li>Sign required documents</li>
                <li>Book meetings and earn commissions</li>
                <li>Track your earnings and payouts</li>
              </ul>
            </div>
            
            <p>If you didn't create an account with us, please ignore this email.</p>
            
            <p>Best regards,<br>The Bounty Portal Team</p>
          </div>
          
          <div class="footer">
            <p>This email was sent from Bounty Portal. If you have any questions, please contact our support team.</p>
          </div>
        </body>
        </html>
      `,
      text: `
        Welcome to Bounty Portal!
        
        Hi ${fullName},
        
        Thank you for registering with Bounty Portal! To complete your registration, please verify your email address by visiting this link:
        
        ${verificationUrl}
        
        This verification link will expire in 24 hours.
        
        Once you verify your email, you'll be able to access your dashboard, submit leads, and start earning commissions.
        
        If you didn't create an account with us, please ignore this email.
        
        Best regards,
        The Bounty Portal Team
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Verification email sent to ${email}`);
    } catch (error) {
      console.error('Error sending verification email:', error);
      throw new Error('Failed to send verification email');
    }
  }

  async sendWelcomeEmail(email: string, fullName: string): Promise<void> {
    const mailOptions = {
      from: `"Bounty Portal" <${process.env.SMTP_USER}>`,
      to: email,
      subject: 'Welcome to Bounty Portal - Let\'s Start Earning!',
      html: `
        <!DOCTYPE html>
        <html lang="en">
        <head>
          <meta charset="UTF-8">
          <meta name="viewport" content="width=device-width, initial-scale=1.0">
          <title>Welcome to Bounty Portal</title>
          <style>
            body {
              font-family: Arial, sans-serif;
              line-height: 1.6;
              color: #333;
              max-width: 600px;
              margin: 0 auto;
              padding: 20px;
            }
            .header {
              background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
              color: white;
              padding: 30px;
              text-align: center;
              border-radius: 10px 10px 0 0;
            }
            .content {
              background: #f9f9f9;
              padding: 30px;
              border-radius: 0 0 10px 10px;
            }
            .feature {
              background: white;
              padding: 20px;
              margin: 15px 0;
              border-radius: 8px;
              border-left: 4px solid #667eea;
            }
            .cta-button {
              display: inline-block;
              background: #667eea;
              color: white;
              padding: 15px 30px;
              text-decoration: none;
              border-radius: 5px;
              margin: 20px 0;
              font-weight: bold;
            }
          </style>
        </head>
        <body>
          <div class="header">
            <h1>🎉 Welcome to Bounty Portal!</h1>
            <p>Your email has been verified - let's start earning!</p>
          </div>
          
          <div class="content">
            <p>Hi ${fullName},</p>
            
            <p>Congratulations! Your email has been successfully verified and your account is now active. You're all set to start earning substantial commissions through our referral program.</p>
            
            <div class="feature">
              <h3>🎯 How It Works</h3>
              <ol>
                <li><strong>Submit Leads:</strong> Find high-value business opportunities</li>
                <li><strong>Sign Documents:</strong> Complete required NDAs and disclaimers</li>
                <li><strong>Book Meetings:</strong> Connect qualified prospects with our team</li>
                <li><strong>Earn Commissions:</strong> Get 50% of the profits from successful deals</li>
              </ol>
            </div>
            
            <div class="feature">
              <h3>💰 Earning Potential</h3>
              <p>With our 50/50 profit sharing model, the sky's the limit! Focus on substantial business opportunities and watch your earnings grow.</p>
            </div>
            
            <div class="feature">
              <h3>📋 Next Steps</h3>
              <p>1. Access your dashboard to explore the platform<br>
              2. Review and sign required agreements<br>
              3. Submit your first lead<br>
              4. Start earning commissions!</p>
            </div>
            
            <div style="text-align: center;">
              <a href="${process.env.BASE_URL || 'http://localhost:5000'}/dashboard" class="cta-button">Access Your Dashboard</a>
            </div>
            
            <p>If you have any questions or need assistance getting started, don't hesitate to reach out to our support team.</p>
            
            <p>Welcome aboard!<br>The Bounty Portal Team</p>
          </div>
        </body>
        </html>
      `,
    };

    try {
      await this.transporter.sendMail(mailOptions);
      console.log(`Welcome email sent to ${email}`);
    } catch (error) {
      console.error('Error sending welcome email:', error);
    }
  }
}

// Generate a secure random token
export function generateVerificationToken(): string {
  return randomBytes(32).toString('hex');
}

export const emailService = new EmailService();