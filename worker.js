export default {
  async fetch(request, env) {
    const allowedOrigin = env.ALLOWED_ORIGIN || "https://kossayhaking-commits.github.io";

    const corsHeaders = {
      "Access-Control-Allow-Origin": allowedOrigin,
      "Access-Control-Allow-Methods": "POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type",
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    if (request.method !== "POST") {
      return new Response(JSON.stringify({ error: "Method not allowed" }), {
        status: 405,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    try {
      const { credential, email, playerId, packageName } = await request.json();

       if (!credential  !playerId  !packageName) {
        return new Response(JSON.stringify({ error: "بيانات الطلب ناقصة." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const verifyUrl = https://oauth2.googleapis.com/tokeninfo?id_token=${encodeURIComponent(credential)};
      const googleRes = await fetch(verifyUrl);
      if (!googleRes.ok) {
        return new Response(JSON.stringify({ error: "رمز Google غير صالح أو منتهي." }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const payload = await googleRes.json();
      const emailVerified = payload.email_verified === true || payload.email_verified === "true";

      if (!payload.email  !emailVerified  payload.aud !== env.GOOGLE_CLIENT_ID) {
        return new Response(JSON.stringify({ error: "تعذر التحقق من حساب Google." }), {
          status: 401,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      if (email && email.trim().toLowerCase() !== payload.email.toLowerCase()) {
        return new Response(JSON.stringify({ error: "البريد الإلكتروني غير مطابق للحساب الموثّق." }), {
          status: 400,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      const orderId = "FF-" + Date.now().toString().slice(-6);
      const text = [
        "💎 طلب شحن جديد - DIAMOND FF",
        🔖 رقم الطلب: ${orderId},
        📧 البريد الموثّق: ${payload.email},
        🎮 Player ID: ${String(playerId).trim()},
        📦 الباقة: ${String(packageName).trim()},
        🕒 الوقت: ${new Date().toISOString()},
      ].join("\n");

      const tgRes = await fetch(
        https://api.telegram.org/bot${env.TELEGRAM_BOT_TOKEN}/sendMessage,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: env.TELEGRAM_CHAT_ID,
            text,
          }),
        }
      );

      if (!tgRes.ok) {
        return new Response(JSON.stringify({ error: "فشل إرسال الإشعار إلى تيليجرام." }), {
          status: 502,
          headers: { ...corsHeaders, "Content-Type": "application/json" },
        });
      }

      return new Response(JSON.stringify({ ok: true, orderId }), {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    } catch (err) {
      return new Response(JSON.stringify({ error: "حدث خطأ أثناء معالجة الطلب." }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }
  },
};
