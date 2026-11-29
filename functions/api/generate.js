export async function onRequestPost(context) {
  try {
    const { messages } = await context.request.json();

    // CloudflareのAI機能（バインディング名: AI）が設定されているか確認
    if (!context.env.AI) {
      return new Response(
        JSON.stringify({ error: "Cloudflare側でAIバインディング（変数名: AI）が設定されていません" }),
        { status: 500, headers: { "Content-Type": "application/json" } }
      );
    }

    const systemPrompt = `あなたはプロのゲーム開発者です。ユーザーとの会話履歴をもとに、ブラウザで即座に動作するHTML5ゲームのコードを作成・修正してください。
ルール：
- 修正依頼が来た場合は、直前のコードをベースに要望を反映した「完全な最新コード」を出力すること（省略しないこと）。
- HTML、CSS、JavaScriptをすべて1つのHTMLファイルにまとめること。
- 外部の画像や音声ファイルは一切使わず、Canvasの図形描画や絵文字、Web Audio APIなどで完結させること。
- 説明文や挨拶は一切書かず、HTMLコードのみを出力すること（\`\`\`html などのマークダウン記法も不要）。`;

    // Cloudflare Workers AI用の形式に会話履歴を変換
    const formattedMessages = [
      { role: "system", content: systemPrompt },
      ...messages.map(m => ({
        role: m.role === "model" ? "assistant" : "user",
        content: m.parts.text
      }))
    ];

    // Cloudflare内蔵のAIモデルを直接実行（APIキー不要）
    const response = await context.env.AI.run(
      "@cf/qwen/qwen2.5-coder-32b-instruct",
      {
        messages: formattedMessages,
        max_tokens: 4096
      }
    );

    let code = response.response || "";
    // マークダウンのコードブロックが含まれていたら除去
    code = code.replace(/^```html\n?/i, "").replace(/```$/i, "").trim();

    return new Response(JSON.stringify({ code }), {
      headers: { "Content-Type": "application/json" }
    });
  } catch (error) {
    return new Response(JSON.stringify({ error: error.message }), {
      status: 500,
      headers: { "Content-Type": "application/json" }
    });
  }
}
