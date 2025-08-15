#!/usr/bin/env node
import { generateNicheKeywords } from './keywordGenerator';
import { scrapeKeywords } from './scraper';
import { buildReport, suggestTopKeywords } from './analyzer';
import { createExcelReport } from './report';
import { sendEmailWithAttachment } from './email';

async function main() {
  // const baseKeyword = process.argv.slice(2).join(' ') || 'Chatbot Development';
  // console.log(`Base keyword: ${baseKeyword}`);

  // console.log('Generating niche keywords...');
  // const keywords = await generateNicheKeywords(baseKeyword, 50);
  // console.log(`Generated ${keywords.length} keywords.`);
  const keywords = ['Chatbot Development', 'Chatbot Setup', 'Chatbot Integration', 'Chatbot Development', 'Chatbot Setup', 'Chatbot Integration'];

  console.log('Scraping Fiverr... (this may take several minutes)');
  const results = await scrapeKeywords(keywords, 2);

  console.log('Analyzing...');
  const report = buildReport(keywords, results);

  console.log('Suggesting top 5 keywords:');
  const suggestions = suggestTopKeywords(report, 5);
  suggestions.forEach((s, idx) => {
    console.log(`${idx + 1}. ${s.keyword} (score=${s.score.toFixed(3)})`);
  });

  console.log('Creating Excel report...');
  const file = await createExcelReport(report);
  console.log('Saved report:', file);

  console.log('Emailing report...');
  const emailRes = await sendEmailWithAttachment(file);
  if (emailRes.sent) {
    console.log('Email sent.');
  } else {
    console.log('Email skipped or failed. Configure SMTP env to enable sending.');
  }

  console.log('Done.');
}

main().catch(err => {
  console.log('--------------------------------');
  console.error(err);
  process.exit(1);
});
