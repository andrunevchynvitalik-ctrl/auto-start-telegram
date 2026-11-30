
const http = require("http");

const PORT = process.env.PORT || 10000;
const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

const server = http.createServer(async (req, res) => {
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  if (req.method === "OPTIONS") {
    res.writeHead(204);
    return res.end();
  }

  if (req.url === "/health" && req.method === "GET") {
    res.writeHead(200, { "Content-Type": "application/json" });
    return res.end(JSON.stringify({ ok: true }));
  }

  if (req.url !== "/order" || req.method !== "POST") {
    res.writeHead(404);
    return res.end("Not found");
  }

  if (!BOT_TOKEN || !CHAT_ID) {
    res.writeHead(500);
    return res.end("Server configuration error");
  }

  let body = "";

  req.on("data", chunk => {
    body += chunk;
    if (body.length > 10000) req.destroy();
  });

  req.on("end", async () => {
    try {
      const data = JSON.parse(body);

      const name = String(data.name || "").trim();
      const phone = String(data.phone || "").trim();
      const address = String(data.address || "").trim();
      const quantity = Number(data.quantity || 1);

      if (!name || !phone || !address ||
          !Number.isInteger(quantity) || quantity < 1 || quantity > 3) {
        res.writeHead(400);
        return res.end("Invalid order data");
      }

      const total = quantity * 2999;

      const message =
        "🛒 НОВЕ ЗАМОВЛЕННЯ AUTO START\n\n" +
        "👤 Ім'я: " + name + "\n" +
        "📞 Телефон: " + phone + "\n" +
        "📦 Товар: Jump Starter 2000A\n" +
        "🔢 Кількість: " + quantity + "\n" +
        "💰 Сума: " + total + " грн\n" +
        "🚚 Доставка: Нова Пошта\n" +
        "📍 Адреса: " + address;

      const tg = await fetch(
        "https://api.telegram.org/bot" + BOT_TOKEN + "/sendMessage",
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: CHAT_ID,
            text: message
          })
        }
      );

      const result = await tg.json();

      if (!result.ok) {
        res.writeHead(500);
        return res.end("Telegram delivery failed");
      }

      res.writeHead(200, { "Content-Type": "application/json" });
      res.end(JSON.stringify({ ok: true }));

    } catch (err) {
      res.writeHead(400);
      res.end("Invalid request");
    }
  });
});

server.listen(PORT, () => {
  console.log("AUTO START server started on port " + PORT);
});
