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
    const reply = (body, status = 200) => new Response(body, { status, headers: cors });

    if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: cors });
    if (request.method !== "POST") return reply("Method not allowed", 405);
    if (origin !== ALLOWED_ORIGIN) return reply("Forbidden", 403);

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

    const clean = (value, max = 180) => String(value || "").replace(/[<>]/g, "").slice(0, max);
    const page = clean(payload.page, 180) || "/";
    const title = clean(payload.title, 100);
    const referrer = clean(payload.referrer, 180);
    const visitorType = payload.visitorType === "returning" ? "returning" : "new";
    const visitNumber = Math.max(1, Math.min(999999, Number(payload.visitNumber) || 1));
    const time = new Date().toLocaleString("ru-RU", {
      timeZone: "Europe/Moscow",
      day: "2-digit", month: "2-digit", year: "numeric",
      hour: "2-digit", minute: "2-digit', second: "2-digit"
    });

    let source = "Прямой переход / неизвестно";
    if (referrer) {
      try {
        const u = new URL(referrer);
        source = u.hostname + (u.pathname !== "/" ? u.pathname : "");
      } catch {
        source = referrer;
      }
    }

    const message = [
      visitorType === "new" ? "🆕 Новый посетитель сайта" : "↩️ Повторный визит",
      title ? "📄 Страница: " + title : "📄 Страница: " + page,
      "🔗 Адрес: " + page,
      "🌐 Источник: " + source,
      "🔢 Визит с этого устройства: " + visitNumber,
      "🕒 Время: " + time + " (МСК)"
    ].join("\n");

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
