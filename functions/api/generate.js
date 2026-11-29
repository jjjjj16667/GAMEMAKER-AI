export async function onRequestPost(context) {
  try {
    const { messages } = await context.request.json();
    const apiKey = context.env.GEMINI_API_KEY;

    if (!apiKey) {
      return new Response(JSON.stringify({ error: "APIキーが設定されていません" }), {
        status: 500,
        headers: { "Content-Type": "application/json" }
      });
    }

    const systemInstruction = `あなたはプロのゲーム開発者です。ユーザーとの会話履歴をもとに、ブラウザで即座に動作するHTML5ゲームのコードを作成・修正してください。
ルール：
- 修正依頼が来た場合は、直前のコードをベースに要望を反映した「完全な最新コード」を出力すること（省略しないこと）。
- HTML、CSS、JavaScriptをすべて1つのHTMLファイルにまとめること。
- 外部の画像や音声ファイルは一切使わず、Canvasの図形描画や絵文字、Web Audio APIなどで完結させること。
- 説明文や挨拶は一切書かず、HTMLコードのみを出力すること（\`\`\`html などのマークダウン記法も不要）。`;

    const response = await fetch(
      `https://googleapis.com{apiKey}`,
      {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          systemInstruction: { parts: [{ text: systemInstruction }] },
          contents: messages
        })
      }
    );

    const data = await response.json();
    let code = data.candidates?.?.content?.parts?.?.text || "";
    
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
