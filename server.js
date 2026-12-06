const express = require("express");

const app = express();
const PORT = process.env.PORT || 10000;
const KEY = process.env.CAL_API_KEY;
const TYPES = JSON.parse(process.env.CAL_EVENT_TYPES || "{}");

// Allow only the configured frontend origin(s), comma-separated if needed.
const allowedOrigins = (process.env.ALLOW_ORIGIN || "")
  .split(",")
  .map(value => value.trim())
  .filter(Boolean);

app.use((req, res, next) => {
  const origin = req.headers.origin;

  if (origin && allowedOrigins.includes(origin)) {
    res.setHeader("Access-Control-Allow-Origin", origin);
    res.setHeader("Vary", "Origin");
  }

  res.setHeader("Access-Control-Allow-Methods", "GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") return res.sendStatus(204);
  next();
});

app.get("/health", (_req, res) => {
  res.json({ status: "ok", service: "vaxmap-cal-proxy" });
});

app.get("/api/slots", async (req, res) => {
  const clinicId = String(req.query.clinic || "");
  const eventTypeId = TYPES[clinicId];

  if (!KEY) {
    return res.status(503).json({ error: "Cal.com API is not configured" });
  }

  if (!eventTypeId) {
    return res.status(404).json({ error: "Clinic event type is not configured" });
  }

  const start = new Date().toISOString().slice(0, 10);
  const end = new Date(Date.now() + 14 * 864e5).toISOString().slice(0, 10);

  try {
    const url = new URL("https://api.cal.com/v2/slots");
    url.searchParams.set("eventTypeId", String(eventTypeId));
    url.searchParams.set("start", start);
    url.searchParams.set("end", end);

    const response = await fetch(url, {
      headers: {
        Authorization: `Bearer ${KEY}`,
        "cal-api-version": "2024-09-04"
      }
    });

    if (!response.ok) {
      console.error("Cal.com returned status:", response.status);
      return res.status(502).json({ error: "Cal.com availability service failed" });
    }

    const payload = await response.json();
    const days = payload.data || {};
    const allSlots = Object.values(days)
      .flat()
      .map(slot => slot.start)
      .filter(Boolean)
      .sort();

    return res.json({
      next: allSlots[0] || null,
      count: allSlots.length
    });
  } catch (error) {
    console.error("Availability request failed:", error.message);
    return res.status(502).json({ error: "Availability service is temporarily unavailable" });
  }
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`VaxMap API proxy listening on port ${PORT}`);
});
