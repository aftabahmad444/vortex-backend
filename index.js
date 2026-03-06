const express = require("express");
const cors = require("cors");
const https = require("https");

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

const INSTANCES = [
  "https://cobalt.api.timelessnesses.me",
  "https://cobalt.frontendfriendly.xyz",
  "https://cobalt.urduhack.com",
  "https://cob.freetards.xyz",
  "https://cobalt.drgns.space",
];

async function tryInstance(instance, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const url = new URL(instance + "/");

    const options = {
      hostname: url.hostname,
      path: url.pathname,
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Accept": "application/json",
        "Content-Length": Buffer.byteLength(data),
      },
    };

    const req = https.request(options, (res) => {
      let responseData = "";
      res.on("data", (chunk) => { responseData += chunk; });
      res.on("end", () => {
        try {
          const parsed = JSON.parse(responseData);
          if (parsed.status === "error") {
            reject(new Error(parsed.error?.code || "API error"));
          } else {
            resolve(parsed);
          }
        } catch (e) {
          reject(new Error("Invalid response"));
        }
      });
    });

    req.on("error", reject);
    req.setTimeout(9000, () => {
      req.destroy();
      reject(new Error("Timeout"));
    });

    req.write(data);
    req.end();
  });
}

// Main download route
app.post("/download", async (req, res) => {
  const { url, videoQuality, downloadMode, audioFormat, tiktokH265 } = req.body;

  if (!url) {
    return res.status(400).json({ error: "URL required" });
  }

  const body = {
    url,
    videoQuality: videoQuality || "1080",
    downloadMode: downloadMode || "auto",
    audioFormat: audioFormat || "mp3",
    tiktokH265: tiktokH265 || true,
    tiktokFullAudio: true,
  };

  for (let i = 0; i < INSTANCES.length; i++) {
    try {
      console.log(`Trying instance ${i + 1}: ${INSTANCES[i]}`);
      const result = await tryInstance(INSTANCES[i], body);
      const dlUrl = result.url || result.tunnel || result.picker?.[0]?.url;
      if (dlUrl) {
        return res.json({ success: true, url: dlUrl, status: result.status });
      }
    } catch (e) {
      console.warn(`Instance ${i + 1} failed:`, e.message);
    }
  }

  return res.status(500).json({ error: "All servers failed" });
});

// Health check
app.get("/", (req, res) => {
  res.json({ status: "Vortex Backend Running!", version: "1.0.0" });
});

app.listen(PORT, () => {
  console.log(`Vortex Backend running on port ${PORT}`);
});
