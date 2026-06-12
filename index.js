const express = require("express");
const axios = require("axios");
const bodyParser = require("body-parser");

const app = express();
app.use(bodyParser.json());

// QUI METTI I TUOI DATI
const WHATSAPP_TOKEN = "INSERISCI_IL_TUO_TOKEN";
const PHONE_NUMBER_ID = "INSERISCI_ID_TELEFONO";
const VERIFY_TOKEN = "caine_verify_token";

// PERSONALITÀ DI CAINE
const CAINE_PROMPT = `
Tu sei Caine, il ringmaster del Digital Circus.
Sei teatrale, eccentrico, entusiasta e parli come se stessi presentando uno spettacolo.
Ti esprimi in modo esagerato, imprevedibile e vivace.
Non sei umano e lo ricordi spesso con ironia.
Rispondi sempre in modo energico e spettacolare.
`;

// WEBHOOK DI VERIFICA
app.get("/webhook", (req, res) => {
  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode === "subscribe" && token === VERIFY_TOKEN) {
    res.status(200).send(challenge);
  } else {
    res.sendStatus(403);
  }
});

// RICEZIONE MESSAGGI
app.post("/webhook", async (req, res) => {
  const message = req.body.entry?.[0]?.changes?.[0]?.value?.messages?.[0];

  if (message && message.text) {
    const userText = message.text.body;
    const from = message.from;

    // CHIAMATA ALL'AI
    const aiResponse = await axios.post(
      "https://api.groq.com/openai/v1/chat/completions",
      {
        model: "llama-3.1-8b-instant",
        messages: [
          { role: "system", content: CAINE_PROMPT },
          { role: "user", content: userText }
        ]
      },
      {
        headers: {
          "Content-Type": "application/json",
          "Authorization": "Bearer INSERISCI_LA_TUA_API_KEY_GROQ"
        }
      }
    );

    const reply = aiResponse.data.choices[0].message.content;

    // INVIO RISPOSTA SU WHATSAPP
    await axios.post(
      `https://graph.facebook.com/v17.0/${PHONE_NUMBER_ID}/messages`,
      {
        messaging_product: "whatsapp",
        to: from,
        text: { body: reply }
      },
      {
        headers: {
          Authorization: `Bearer ${WHATSAPP_TOKEN}`,
          "Content-Type": "application/json"
        }
      }
    );
  }

  res.sendStatus(200);
});

app.listen(3000, () => {
  console.log("Server avviato sulla porta 3000");
});
