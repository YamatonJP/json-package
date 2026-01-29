import Replicate from "replicate";

/**
 * Generate AI explanation using Replicate API with Llama 3
 */
export async function generateExplanation(
  prompt: string,
  apiToken: string
): Promise<string> {
  const replicate = new Replicate({
    auth: apiToken,
  });

  const output = await replicate.run("meta/meta-llama-3-8b-instruct", {
    input: {
      prompt,
      max_tokens: 500,
      temperature: 0.7,
    },
  });

  // Handle output - can be string[] or string
  let result = Array.isArray(output) ? output.join("") : String(output) || "";

  // Clean up unwanted English prefixes/suffixes
  result = result
    .replace(/^(Here is|Here's|The explanation|Note:).*?\n/gi, "")
    .replace(/\n(Note:|Here is|Here's).*$/gi, "")
    .trim();

  return result;
}

/**
 * Generate package overview explanation
 */
export async function explainPackage(
  packageName: string,
  description: string | undefined,
  apiToken: string
): Promise<string> {
  const prompt = `【重要】日本語のみで回答してください。英語は使わないでください。前置きや補足説明は不要です。

npmパッケージ「${packageName}」について説明してください。
${description ? `参考情報: ${description}` : ""}

【回答形式】
■ 主な用途
（1-2文で説明）

■ 主な特徴
・特徴1
・特徴2
・特徴3

■ 関連パッケージ
（よく一緒に使われるパッケージがあれば記載）

上記の形式のみで回答してください。`;

  return generateExplanation(prompt, apiToken);
}

/**
 * Analyze breaking changes for major version updates
 */
export async function analyzeBreakingChanges(
  packageName: string,
  currentVersion: string,
  latestVersion: string,
  releaseNotes: string,
  apiToken: string
): Promise<string> {
  const prompt = `【重要】日本語のみで回答してください。英語は使わないでください。前置きや補足説明は不要です。

npmパッケージ「${packageName}」のメジャーバージョンアップデート（${currentVersion} → ${latestVersion}）について、以下のリリースノートから破壊的変更を解析してください。

【リリースノート】
${releaseNotes.slice(0, 4000)}

【回答形式】
■ 破壊的変更（Breaking Changes）
・変更点1
・変更点2
・変更点3

■ 移行手順
1. 手順1
2. 手順2
3. 手順3

■ 注意点
（アップデート時に注意すべきこと）

上記の形式のみで回答してください。リリースノートに情報がない場合は「リリースノートに詳細情報がありません」と記載してください。`;

  return generateExplanation(prompt, apiToken);
}
