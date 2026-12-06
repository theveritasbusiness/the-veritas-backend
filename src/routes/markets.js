import express from "express";
import {
  convertCurrency,
  getChartSeries,
  getMarketMovers,
  getMarketsSnapshot,
  getMarketTape,
  subscribeMarketsStream
} from "../services/marketsService.js";

const router = express.Router();

router.get("/snapshot", async (req, res) => {
  try {
    const data = await getMarketsSnapshot();
    res.setHeader("Cache-Control", "public, max-age=10, s-maxage=15, stale-while-revalidate=60");
    return res.json(data);
  } catch (err) {
    console.error("Error serving /markets/snapshot:", err.message);
    return res.status(503).json({ error: "Markets snapshot unavailable", unavailable: true });
  }
});

router.get("/stream", (req, res) => {
  subscribeMarketsStream(req, res);
});

router.get("/tape", async (req, res) => {
  try {
    const data = await getMarketTape();
    res.setHeader("Cache-Control", "public, max-age=10, s-maxage=15, stale-while-revalidate=60");
    return res.status(data.unavailable ? 503 : 200).json(data);
  } catch (err) {
    console.error("Error serving /markets/tape:", err.message);
    return res.status(503).json({ error: "Market tape unavailable", items: [], unavailable: true });
  }
});

router.get("/movers", async (req, res) => {
  try {
    const exchange = String(req.query.exchange || "nse").toLowerCase();
    const type = String(req.query.type || "gainers").toLowerCase();
    const items = await getMarketMovers(exchange, type);
    res.setHeader("Cache-Control", "public, max-age=10, s-maxage=15, stale-while-revalidate=60");
    return res.status(items.length ? 200 : 503).json(items);
  } catch (err) {
    console.error("Error serving /markets/movers:", err.message);
    return res.status(503).json({ error: "Market movers unavailable", unavailable: true });
  }
});

router.get("/chart", async (req, res) => {
  const symbol = String(req.query.symbol || "nifty").toLowerCase();
  const range = String(req.query.range || "1d").toLowerCase();
  if (symbol !== "nifty" && symbol !== "sensex") {
    return res.status(400).json({ error: "Invalid symbol" });
  }
  try {
    const data = await getChartSeries({ kind: "index", symbol, range });
    res.setHeader("Cache-Control", "public, max-age=15, s-maxage=20, stale-while-revalidate=60");
    return res.json(data);
  } catch (err) {
    if (err.message === "Invalid range") return res.status(400).json({ error: "Invalid range" });
    console.error("Error serving /markets/chart:", err.message);
    return res.status(503).json({ error: "Market chart unavailable", unavailable: true });
  }
});

router.get("/commodities", async (req, res) => {
  const metal = String(req.query.metal || "gold").toLowerCase();
  const range = String(req.query.range || "1d").toLowerCase();
  if (metal !== "gold" && metal !== "silver") {
    return res.status(400).json({ error: "Invalid metal" });
  }
  try {
    const data = await getChartSeries({ kind: "commodity", symbol: metal, range });
    res.setHeader("Cache-Control", "public, max-age=15, s-maxage=20, stale-while-revalidate=60");
    return res.json(data);
  } catch (err) {
    if (err.message === "Invalid range") return res.status(400).json({ error: "Invalid range" });
    console.error("Error serving /markets/commodities:", err.message);
    return res.status(503).json({ error: "Commodities chart unavailable", unavailable: true });
  }
});

router.get("/fx", async (req, res) => {
  const { from = "USD", to = "INR", amount = "1" } = req.query;
  try {
    const data = await convertCurrency(from, to, amount);
    res.setHeader("Cache-Control", "public, max-age=30, s-maxage=60, stale-while-revalidate=300");
    return res.json(data);
  } catch (err) {
    console.error("Error serving /markets/fx:", err.message);
    return res.status(503).json({ error: "FX conversion unavailable", unavailable: true });
  }
});

export default router;
