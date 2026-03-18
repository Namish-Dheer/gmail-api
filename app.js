require("dotenv").config();
const express = require("express");
const { google } = require("googleapis");

const app = express();
app.use(express.json());

// Load from env
const CLIENT_ID = process.env.CLIENT_ID;
const CLIENT_SECRET = process.env.CLIENT_SECRET;
const REFRESH_TOKEN = process.env.REFRESH_TOKEN;

// OAuth setup
const oauth2Client = new google.auth.OAuth2(
  CLIENT_ID,
  CLIENT_SECRET
);

oauth2Client.setCredentials({
  refresh_token: REFRESH_TOKEN
});

// Gmail API
const gmail = google.gmail({
  version: "v1",
  auth: oauth2Client
});

// 📥 Inbox summary route
app.get("/unread", async (req, res) => {
  try {
    const response = await gmail.users.messages.list({
      userId: "me",
      q: "is:unread",
      maxResults: 5
    });

    const messages = response.data.messages || [];

    const emails = [];

    for (let msg of messages) {
      const data = await gmail.users.messages.get({
        userId: "me",
        id: msg.id
      });

      const headers = data.data.payload.headers;

      const subject =
        headers.find(h => h.name === "Subject")?.value || "No Subject";

      const from =
        headers.find(h => h.name === "From")?.value || "Unknown";

      emails.push({ subject, from });
    }

    // 🔥 Format nicely
    let summary = "📬 Your unread emails:\n\n";

    emails.forEach((mail, i) => {
      summary += `${i + 1}. ${mail.subject}\n   From: ${mail.from}\n\n`;
    });

    return res.json({
      summary,
      count: emails.length,
      emails
    });

  } catch (err) {
    console.error(err);
    res.status(500).json({ error: "Failed to fetch emails" });
  }
});

// Start server
app.listen(process.env.PORT, () => {
  console.log(`Server running on http://localhost:${process.env.PORT}`);
});