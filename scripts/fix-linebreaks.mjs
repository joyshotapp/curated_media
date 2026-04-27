/**
 * fix-linebreaks.mjs
 *
 * 批次清理資料庫中所有文章 full_text 的硬換行污染：
 * - 段落內的換行（PDF/HTML 複製痕跡）合併回同一行
 * - 中文字之間的多餘空格（「成 長」→「成長」）
 * - 三個以上連續空行壓縮成兩個
 *
 * 使用方式：
 *   node scripts/fix-linebreaks.mjs
 *   node scripts/fix-linebreaks.mjs --dry-run   (只預覽，不寫入)
 */

import { createRequire } from "module";
import path from "path";
import { fileURLToPath } from "url";
import dotenv from "dotenv";
import pg from "pg";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.join(__dirname, "../.env.local") });

const DRY_RUN = process.argv.includes("--dry-run");

function cleanMarkdownBody(text = "") {
  return text
    // 合併段落內換行（不是標題行、不是空行、不是清單）
    .replace(/([^\n])\n(?!\n)(?!#)(?! )(?![-*])/g, (_, before) => before)
    // 清理中文字之間因合併產生的多餘空格
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, "$1$2")
    // 壓縮超過兩個連續空行
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

async function main() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const { rows } = await client.query(
    "SELECT id, title, full_text FROM articles WHERE full_text IS NOT NULL ORDER BY created_at DESC"
  );

  console.log(`找到 ${rows.length} 篇文章，開始檢查...`);

  let fixed = 0;
  let skipped = 0;

  for (const row of rows) {
    const cleaned = cleanMarkdownBody(row.full_text);
    if (cleaned === row.full_text) {
      skipped++;
      continue;
    }

    // 顯示差異摘要
    const before = row.full_text.slice(0, 200).replace(/\n/g, "↵");
    const after = cleaned.slice(0, 200).replace(/\n/g, "↵");
    console.log(`\n--- ${row.title?.slice(0, 50)} ---`);
    console.log("前: " + before);
    console.log("後: " + after);

    if (!DRY_RUN) {
      await client.query(
        "UPDATE articles SET full_text = $1 WHERE id = $2",
        [cleaned, row.id]
      );
    }
    fixed++;
  }

  await client.end();

  console.log(`\n完成！修正 ${fixed} 篇，${skipped} 篇無需修改。${DRY_RUN ? "（dry-run，未寫入）" : ""}`);
}

main().catch(e => { console.error(e); process.exit(1); });
