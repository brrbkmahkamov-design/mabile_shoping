
const express = require("express");
const cors = require("cors");
require("dotenv").config();
const crypto = require("crypto");

const app = express();

app.use(cors({
    origin: "https://brrbkmahkamov-design.github.io"
}));

app.use(express.json({ limit: "20kb" }));

const BOT_TOKEN = process.env.BOT_TOKEN;
const ADMIN_CHAT_ID = process.env.ADMIN_CHAT_ID;

function verifyTelegramData(initData) {
    if (!initData || !BOT_TOKEN) return null;

    const params = new URLSearchParams(initData);
    const hash = params.get("hash");

    if (!hash) return null;

    params.delete("hash");

    const dataCheckString = [...params.entries()]
        .sort(([a], [b]) => a.localeCompare(b))
        .map(([key, value]) => `${key}=${value}`)
        .join("\n");

    const secret = crypto
        .createHmac("sha256", "WebAppData")
        .update(BOT_TOKEN)
        .digest();

    const calculatedHash = crypto
        .createHmac("sha256", secret)
        .update(dataCheckString)
        .digest("hex");

    const a = Buffer.from(hash, "hex");
    const b = Buffer.from(calculatedHash, "hex");

    if (a.length !== b.length ||
        !crypto.timingSafeEqual(a, b)) {
        return null;
    }

    const authDate = Number(params.get("auth_date"));

    if (!authDate ||
        Date.now() / 1000 - authDate > 3600) {
        return null;
    }

    try {
        return JSON.parse(params.get("user"));
    } catch {
        return null;
    }
}

app.get("/", (req, res) => {
    res.send("MOBILE SHOP SERVER ishlayapti!");
});

app.post("/api/order", async (req, res) => {
    try {
        const user = verifyTelegramData(req.body.initData);

        if (!user) {
            return res.status(401).json({
                error: "Telegram tekshiruvi muvaffaqiyatsiz"
            });
        }

        const products = req.body.products;

        if (!Array.isArray(products) ||
            products.length === 0 ||
            products.length > 20) {
            return res.status(400).json({
                error: "Buyurtma noto'g'ri"
            });
        }

        let total = 0;
        const lines = [];

        for (const item of products) {
            const quantity = Number(item.quantity);
            const price = Number(item.price);
            const name = String(item.name || "").slice(0, 60);

            if (!name ||
                !Number.isSafeInteger(quantity) ||
                quantity < 1 ||
                quantity > 20 ||
                !Number.isSafeInteger(price) ||
                price < 0) {
                return res.status(400).json({
                    error: "Mahsulot ma'lumoti noto'g'ri"
                });
            }

            total += price * quantity;

            if (!Number.isSafeInteger(total) ||
                total > 1000000000) {
                return res.status(400).json({
                    error: "Buyurtma summasi noto'g'ri"
                });
            }

            lines.push(
                `${name} x ${quantity} — ${(
                    price * quantity
                ).toLocaleString("uz-UZ")} so'm`
            );
        }

        const message = [
            "🛍 YANGI MOBILE SHOP BUYURTMASI",
            "",
            `👤 Xaridor: ${user.first_name || "Telegram foydalanuvchisi"}`,
            `🆔 Telegram ID: ${user.id}`,
            "",
            ...lines,
            "",
            `💰 Jami: ${total.toLocaleString("uz-UZ")} so'm`
        ].join("\n");

        const response = await fetch(
            `https://api.telegram.org/bot${BOT_TOKEN}/sendMessage`,
            {
                method: "POST",
                headers: {
                    "Content-Type": "application/json"
                },
                body: JSON.stringify({
                    chat_id: ADMIN_CHAT_ID,
                    text: message
                })
            }
        );

        const result = await response.json();

        if (!result.ok) {
            throw new Error("Telegram xabar yubormadi");
        }

        res.json({ success: true });

    } catch (error) {
        console.error("Order error:", error.message);

        res.status(500).json({
            error: "Buyurtmani yuborishda xatolik"
        });
    }
});

const PORT = process.env.PORT || 3000;

app.listen(PORT, () => {
    console.log(`MOBILE SHOP server: ${PORT}`);
});
