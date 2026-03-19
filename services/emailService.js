// emailService.js
const nodemailer = require("nodemailer");
require("dotenv").config();

class EmailService {
  constructor() {
    this.transporter = nodemailer.createTransport({
      service: process.env.EMAIL_SERVICE || "gmail",
      auth: {
        user: process.env.EMAIL_USER,
        pass: process.env.EMAIL_PASSWORD,
      },
    });
  }

  // Verify email configuration
  async verifyConnection() {
    try {
      await this.transporter.verify();
      console.log("✅ Email server connection verified");
      return true;
    } catch (error) {
      console.error("❌ Email server connection failed:", error);
      return false;
    }
  }

  // Send report email
  async sendReport(reportData) {
    const {
      to,
      subject,
      body,
      reportType,
      reportContent,
      reportFormat = "csv",
      filename,
      timestamp,
    } = reportData;

    try {
      const mailOptions = {
        from: `"Inventory System" <${process.env.EMAIL_USER}>`,
        to: to,
        subject: subject,
        text: body,
        html: this.generateEmailTemplate(reportData),
        attachments: [
          {
            filename:
              filename ||
              `${reportType}-report-${
                new Date().toISOString().split("T")[0]
              }.${reportFormat}`,
            content: reportContent,
            encoding: "utf-8",
          },
        ],
      };

      const info = await this.transporter.sendMail(mailOptions);

      return {
        success: true,
        messageId: info.messageId,
        timestamp: new Date().toISOString(),
      };
    } catch (error) {
      console.error("Error sending email:", error);
      throw error;
    }
  }

  // Generate HTML email template
  generateEmailTemplate(data) {
    return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>${data.subject}</title>
      <style>
        * {
          margin: 0;
          padding: 0;
          box-sizing: border-box;
        }
        
        body {
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Oxygen, Ubuntu, sans-serif;
          line-height: 1.6;
          color: #333;
          background-color: #f5f7fa;
        }
        
        .email-container {
          max-width: 600px;
          margin: 0 auto;
          background: white;
          border-radius: 10px;
          overflow: hidden;
          box-shadow: 0 4px 20px rgba(0,0,0,0.1);
        }
        
        .email-header {
          background: linear-gradient(135deg, #667eea 0%, #764ba2 100%);
          color: white;
          padding: 30px 20px;
          text-align: center;
        }
        
        .email-header h1 {
          font-size: 24px;
          margin-bottom: 10px;
          font-weight: 600;
        }
        
        .email-header p {
          opacity: 0.9;
          font-size: 14px;
        }
        
        .email-content {
          padding: 30px;
        }
        
        .report-card {
          background: #f8f9fa;
          border-radius: 8px;
          padding: 20px;
          margin: 20px 0;
          border-left: 4px solid #667eea;
        }
        
        .report-info {
          display: grid;
          grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
          gap: 15px;
          margin: 20px 0;
        }
        
        .info-item {
          background: white;
          padding: 12px;
          border-radius: 6px;
          box-shadow: 0 2px 4px rgba(0,0,0,0.05);
        }
        
        .info-label {
          font-size: 12px;
          color: #666;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 4px;
        }
        
        .info-value {
          font-size: 14px;
          font-weight: 600;
          color: #333;
        }
        
        .attachment-card {
          background: #e8f4fc;
          border: 1px dashed #4dabf7;
          border-radius: 8px;
          padding: 20px;
          margin: 25px 0;
          text-align: center;
        }
        
        .attachment-icon {
          font-size: 32px;
          margin-bottom: 10px;
        }
        
        .attachment-name {
          font-weight: 600;
          margin: 10px 0;
        }
        
        .btn {
          display: inline-block;
          background: #667eea;
          color: white;
          padding: 12px 24px;
          text-decoration: none;
          border-radius: 6px;
          font-weight: 600;
          margin-top: 10px;
          transition: all 0.3s ease;
        }
        
        .btn:hover {
          background: #5a67d8;
          transform: translateY(-2px);
        }
        
        .email-footer {
          background: #f8f9fa;
          padding: 20px;
          text-align: center;
          border-top: 1px solid #e9ecef;
          color: #666;
          font-size: 12px;
        }
        
        .footer-links a {
          color: #667eea;
          text-decoration: none;
          margin: 0 10px;
        }
        
        .alert {
          background: #fff3cd;
          border: 1px solid #ffecb5;
          color: #856404;
          padding: 12px;
          border-radius: 6px;
          margin: 20px 0;
          font-size: 14px;
        }
      </style>
    </head>
    <body>
      <div class="email-container">
        <div class="email-header">
          <h1>📊 ${data.subject}</h1>
          <p>Automated Report from Inventory Management System</p>
        </div>
        
        <div class="email-content">
          <div class="report-card">
            <h2>${
              data.reportType.charAt(0).toUpperCase() + data.reportType.slice(1)
            } Report</h2>
            <p>This report has been automatically generated and contains important business data.</p>
          </div>
          
          <div class="report-info">
            <div class="info-item">
              <div class="info-label">Report Type</div>
              <div class="info-value">${data.reportType}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Format</div>
              <div class="info-value">${data.reportFormat.toUpperCase()}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Generated</div>
              <div class="info-value">${new Date(
                data.timestamp
              ).toLocaleString()}</div>
            </div>
            <div class="info-item">
              <div class="info-label">Recipient</div>
              <div class="info-value">${data.to}</div>
            </div>
          </div>
          
          <div class="alert">
            ⚠️ <strong>Note:</strong> This report contains sensitive business information. 
            Please handle it with care and ensure proper access controls.
          </div>
          
          <div class="attachment-card">
            <div class="attachment-icon">📎</div>
            <div class="attachment-name">${
              data.filename || `${data.reportType}-report.csv`
            }</div>
            <p>The report is attached to this email as a ${data.reportFormat.toUpperCase()} file.</p>
          </div>
          
          <p style="margin-top: 25px; font-size: 14px; color: #666;">
            This is an automated email. If you believe you received this in error or have any questions, 
            please contact your system administrator.
          </p>
        </div>
        
        <div class="email-footer">
          <p>Inventory Management System</p>
          <p>© ${new Date().getFullYear()} All rights reserved</p>
          <div class="footer-links">
            <a href="#">Dashboard</a> | 
            <a href="#">Settings</a> | 
            <a href="#">Help</a>
          </div>
        </div>
      </div>
    </body>
    </html>
    `;
  }
}

module.exports = new EmailService();
