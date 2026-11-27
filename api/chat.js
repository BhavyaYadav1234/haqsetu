export default async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({ error: "Method not allowed" });
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return res.status(200).json({
      keyNotSet: true,
      message: "GEMINI_API_KEY not set on server — using built-in fallback assistant."
    });
  }

  try {
    const { systemPrompt, messages } = req.body || {};
    const models = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
    let lastError = "Gemini API error";

    for (const model of models) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(apiKey)}`;
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemPrompt }] },
          contents: (messages || []).slice(-10).map((m) => ({
            role: m.sender === "user" ? "user" : "model",
            parts: [{ text: m.text }]
          })),
          generationConfig: {
            responseMimeType: "application/json"
          }
        })
      });

      if (response.ok) {
        const data = await response.json();
        const rawText = data?.candidates?.[0]?.content?.parts?.[0]?.text || "{}";
        const parsed = JSON.parse(rawText);
        return res.status(200).json({ keyNotSet: false, modelUsed: model, result: parsed });
      }
      lastError = `HTTP ${response.status}: ${await response.text()}`;
    }

    return res.status(502).json({ error: lastError });
  } catch (err) {
    return res.status(500).json({ error: err.message || "Internal server error" });
  }
}