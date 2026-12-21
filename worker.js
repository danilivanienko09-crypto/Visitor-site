const ALLOWED_ORIGIN = "https://danilivanienko09-crypto.github.io";

export default {
  async fetch(request, env) {
    const origin = request.headers.get("Origin") || "";
    const cors = {
      "Access-Control-Allow-Origin": ALLOWED_ORIGIN,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
      "Vary": "Origin"
    };

    const reply = (body, status = 200) =>
      new Response(body, { status, headers: cors });

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: cors });
    }
    if (request.method !== "POST") {
      return reply("Method not allowed", 405);
    }
    if (origin !== ALLOWED_ORIGIN) {
      return reply("Forbidden", 403);
    }

    if (!env.TELEGRAM_BOT_TOKEN || !env.TELEGRAM_CHAT_ID) {
      console.error("Missing Telegram environment variable", {
        hasToken: Boolean(env.TELEGRAM_BOT_TOKEN),
        hasChatId: Boolean(env.TELEGRAM_CHAT_ID)
      });
      return reply("Telegram configuration is missing", 500);
    }

    let payload;
    try {
      payload = await request.json();
    } catch (error) {
      console.error("Invalid request JSON:", error);
      return reply("Invalid JSON", 400);
    }

    const page = String(payload.page || "/").slice(0, 180);
    const referrer = String(payload.referrer || "").slice(0, 180);
    const time = new Date().toLocaleString("ru-RU", {
      timeZone: "Europe/Moscow",
      dateStyle: "short",
      timeStyle: "short"
    });

    const message = [
      "👀 Новый визит на сайт",
      "Страница: " + page,
      referrer ? "Источник: " + referrer : "",
      "Время: " + time
    ].filter(Boolean).join("\n");

    try {
      const telegramResponse = await fetch(
        `https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text: message,
            disable_web_page_preview: true
          })
        }
      );

      const result = await telegramResponse.json();

      if (!telegramResponse.ok || !result.ok) {
        console.error("Telegram API rejected sendMessage:", {
          status: telegramResponse.status,
          description: result.description || "Unknown Telegram API error",
          error_code: result.error_code
        });
        return reply("Telegram API error: " + (result.description || telegramResponse.status), 502);
      }

      return reply("OK");
    } catch (error) {
      console.error("Telegram request failed:", error);
      return reply("Telegram request failed", 502);
    }
  }
};
