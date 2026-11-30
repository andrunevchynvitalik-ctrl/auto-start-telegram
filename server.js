
const http = require("http");

const PORT = process.env.PORT || 10000;

const BOT_TOKEN = process.env.BOT_TOKEN;
const CHAT_ID = process.env.CHAT_ID;

const MAX_BODY_SIZE = 10000;

const server = http.createServer(async (req, res) => {
    res.setHeader("Access-Control-Allow-Origin", "*");
    res.setHeader("Access-Control-Allow-Methods", "GET, POST, OPTIONS");
    res.setHeader("Access-Control-Allow-Headers", "Content-Type");

    res.setHeader("Content-Type", "application/json; charset=utf-8");

    if (req.method === "OPTIONS") {
        res.writeHead(204);
        return res.end();
    }

    const pathname = new URL(req.url, "http://localhost").pathname;

    // ПОТРІБНИЙ НАМ РЯДОК ДЛЯ ПЕРЕВІРКИ ЗАПИТІВ
    console.log("Отримано запит:", req.method, pathname);

    if (pathname === "/" || pathname === "/health") {
        res.writeHead(200);
        return res.end(JSON.stringify({
            ok: true,
            message: "Auto Start server is working"
        }));
    }

    if (pathname === "/order" && req.method === "POST") {
        try {
            let body = "";
            let bodySize = 0;

            for await (const chunk of req) {
                bodySize += chunk.length;

                if (bodySize > MAX_BODY_SIZE) {
                    res.writeHead(413);
                    return res.end(JSON.stringify({
                        ok: false,
                        error: "Занадто великий запит"
                    }));
                }

                body += chunk.toString();
            }

            console.log("Отримано дані замовлення:", body);

            const order = JSON.parse(body);

            const name = String(order.name || "").trim();
            const phone = String(order.phone || "").trim();
            const address = String(order.address || "").trim();
            const quantity = Number(order.quantity);

            if (!name || !phone || !address) {
                res.writeHead(400);
                return res.end(JSON.stringify({
                    ok: false,
                    error: "Заповніть усі поля"
                }));
            }

            if (
                !Number.isInteger(quantity) ||
                quantity < 1 ||
                quantity > 3
            ) {
                res.writeHead(400);
                return res.end(JSON.stringify({
                    ok: false,
                    error: "Неправильна кількість товару"
                }));
            }

            if (!BOT_TOKEN || !CHAT_ID) {
                console.error("Помилка: BOT_TOKEN або CHAT_ID не налаштовані");

                res.writeHead(500);
                return res.end(JSON.stringify({
                    ok: false,
                    error: "Помилка налаштування сервера"
                }));
            }

            const price = 2999;
            const total = quantity * price;

            const message =
                "🚗 НОВЕ ЗАМОВЛЕННЯ — AUTO START\n\n" +
                "📦 Товар: Jump Starter 2000A\n" +
                "💰 Ціна: " + price + " грн\n" +
                "🔢 Кількість: " + quantity + "\n" +
                "💵 Сума: " + total + " грн\n\n" +
                "👤 Ім'я: " + name + "\n" +
                "📞 Телефон: " + phone + "\n" +
                "📍 Адреса / відділення Нової пошти: " + address;

            console.log("Відправляємо замовлення в Telegram...");

            const telegramResponse = await fetch(
                `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
                {
                    method: "POST",
                    headers: {
                        "Content-Type": "application/json"
                    },
                    body: JSON.stringify({
                        chat_id: CHAT_ID,
                        text: message
                    })
                }
            );

            const telegramResult = await telegramResponse.json();

            if (!telegramResponse.ok || !telegramResult.ok) {
                console.error("Помилка Telegram:", telegramResult);

                res.writeHead(502);
                return res.end(JSON.stringify({
                    ok: false,
                    error: "Не вдалося відправити замовлення в Telegram"
                }));
            }

            console.log("Замовлення успішно відправлено в Telegram!");

            res.writeHead(200);
            return res.end(JSON.stringify({
                ok: true,
                message: "Замовлення успішно відправлено"
            }));

        } catch (error) {
            console.error("Помилка обробки замовлення:", error);

            res.writeHead(500);
            return res.end(JSON.stringify({
                ok: false,
                error: "Помилка сервера"
            }));
        }
    }

    res.writeHead(404);
    return res.end(JSON.stringify({
        ok: false,
        error: "Not found"
    }));
});

server.listen(PORT, () => {
    console.log("AUTO START server started on port " + PORT);
});
