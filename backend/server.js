// ============================================================
// server.js - The BRAIN of our backend
// ------------------------------------------------------------
// Think of this like a MIDDLEMAN at a restaurant:
//   - Frontend (customer) gives order to this server (waiter)
//   - This server takes the order to Gemini API (kitchen)
//   - Gemini cooks the response and gives it back
//   - We serve it back to the frontend
// ============================================================

require("dotenv").config();

const express = require("express");
const cors = require("cors");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const app = express();
const PORT = process.env.PORT || 3000;

// CORS: allows our frontend (different URL) to talk to this backend
app.use(cors());

// Parse incoming JSON. 10mb limit needed for base64 images
app.use(express.json({ limit: "10mb" }));

// ============================================================
// GEMINI SETUP
// ============================================================

// process.env.GEMINI_API_KEY reads from .env file — key stays hidden!
const genAI = new GoogleGenerativeAI(process.env.GEMINI_API_KEY);
const model = genAI.getGenerativeModel({ model: "gemini-2.5-flash" });// HELPER: Build the prompt we send to Gemini
// ============================================================
function buildPrompt(platform, tone, topic) {
    return `
    You are a social media expert. Generate a ${tone} caption for ${platform}.
    ${topic ? `The topic is: "${topic}"` : "Use the uploaded image as context."}

    Rules:
    - Write ONLY for ${platform} (style, length, format must match the platform)
    - Tone must be: ${tone}
    - Include relevant emojis
    - Include 5-8 hashtags at the end
    - Keep it engaging and ready to post
    - Instagram: longer, storytelling style
    - Twitter: max 280 characters, punchy and short
    - LinkedIn: professional, add a call-to-action

    Return ONLY the caption. No explanations. No labels. Just the post.
  `;
}

// ============================================================
// MAIN ROUTE: POST /api/generate
// ------------------------------------------------------------
// req = data COMING IN from frontend
// res = what we send BACK to frontend
// ============================================================
app.post("/api/generate", async (req, res) => {
    try {
        const { platform, tone, topic, imageBase64, imageMimeType } = req.body;

        // Validate inputs
        if (!platform || !tone) {
            return res.status(400).json({ error: "Platform and tone are required." });
        }
        if (!topic && !imageBase64) {
            return res.status(400).json({ error: "Please provide a topic or an image." });
        }

        const prompt = buildPrompt(platform, tone, topic);
        let result;

        if (imageBase64) {
            // Send image + text together to Gemini (multimodal)
            result = await model.generateContent([
                prompt,
                {
                    inlineData: {
                        mimeType: imageMimeType || "image/jpeg",
                        data: imageBase64,
                    },
                },
            ]);
        } else {
            // Text only
            result = await model.generateContent(prompt);
        }

        const caption = result.response.text();
        res.json({ caption });

    } catch (error) {
        console.error("Gemini API error:", error.message);
        res.status(500).json({ error: "Something went wrong. Please try again." });
    }
});

app.listen(PORT, () => {
    console.log(`✅ ContentGenie backend running at http://localhost:${PORT}`);
    console.log(`📡 POST /api/generate is ready!`);
});