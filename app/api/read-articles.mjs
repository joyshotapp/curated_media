// 讀取文章全文供評鑑使用
import pg from 'pg';
const { Client } = pg;

const DB_URL = 'postgresql://stevechen:TtK9kiWOPZS8o1GwlRquz7EBQDVH2sfv@localhost:54329/curated_media';
const IDS = [
  'b53b15a7-d656-4020-b6b4-1fecaa0ea7d9',
  '215d69e4-f3d1-4b7b-a573-20d5e72e7bee',
  '9f22d7c1-4d89-45f7-a441-b26106680cc7',
  'fa5dd93c-bda8-4674-879d-132ea5523827',
  '3997d0ad-26fa-4d0f-88da-9cdce2bfd41a',
  '9cf01d8a-1dc5-4cca-a021-9e869b348ea6',
  '5ec9b743-a9d4-4617-a13d-41d149004849',
];

const client = new Client({ connectionString: DB_URL });
await client.connect();

const res = await client.query(
  `SELECT id, title, content_type, subtitle, deck, summary, topics, hero_image_url, key_points, why_it_matters, sections, full_text, importance_score, taiwan_angle
   FROM articles WHERE id = ANY($1) ORDER BY created_at`,
  [IDS]
);

for (const row of res.rows) {
  console.log('\n========================================');
  console.log(`[${row.content_type}] ${row.title}`);
  console.log('--- subtitle:', row.subtitle?.slice(0, 100));
  console.log('--- deck:', row.deck?.slice(0, 120));
  console.log('--- summary:', row.summary?.slice(0, 150));
  console.log('--- topics:', JSON.stringify(row.topics));
  console.log('--- importance_score:', row.importance_score);
  console.log('--- hero_image_url:', row.hero_image_url?.slice(0, 80));
  console.log('--- sections:', JSON.stringify(row.sections));
  console.log('--- key_points:', JSON.stringify(row.key_points)?.slice(0, 200));
  console.log('--- taiwan_angle:', row.taiwan_angle?.slice(0, 150));
  console.log('--- full_text (first 1200 chars):');
  console.log(row.full_text?.slice(0, 1200));
  console.log('--- full_text length:', row.full_text?.length);
}

await client.end();
