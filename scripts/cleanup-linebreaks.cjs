// cleanup-linebreaks.cjs - run inside API container
const pg = require('pg');

function cleanMarkdownBody(text) {
  return text
    .replace(/([^\n])\n(?!\n)(?!#)(?! )(?![-*])/g, (_, before) => before)
    .replace(/([\u4e00-\u9fff])\s+([\u4e00-\u9fff])/g, '$1$2')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function main() {
  const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  const { rows } = await client.query(
    'SELECT id, title, full_text FROM articles WHERE full_text IS NOT NULL ORDER BY created_at DESC'
  );
  console.log('找到 ' + rows.length + ' 篇文章');

  let fixed = 0, skipped = 0;
  for (const row of rows) {
    const cleaned = cleanMarkdownBody(row.full_text);
    if (cleaned === row.full_text) { skipped++; continue; }
    await client.query('UPDATE articles SET full_text = $1 WHERE id = $2', [cleaned, row.id]);
    fixed++;
    console.log('修正: ' + (row.title || '').slice(0, 60));
  }

  await client.end();
  console.log('完成！修正 ' + fixed + ' 篇，' + skipped + ' 篇無需修改。');
}

main().catch(e => { console.error(e); process.exit(1); });
