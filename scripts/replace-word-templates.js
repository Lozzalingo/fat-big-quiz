#!/usr/bin/env node
/**
 * Replace Word template downloads on CDN and update all DB references.
 * Uploads fresh .docx files from ~/Downloads/word doc/ and swaps out
 * every product's downloadFile JSON that references the old filename.
 *
 * Usage:
 *   node scripts/replace-word-templates.js --dry-run
 *   node scripts/replace-word-templates.js
 */

require(require('path').join(__dirname, '..', 'server', 'node_modules', 'dotenv')).config({
  path: require('path').join(__dirname, '..', 'server', '.env'),
});

const fs   = require('fs');
const path = require('path');
const { PrismaClient } = require(path.join(__dirname, '..', 'server', 'node_modules', '@prisma/client'));
const { s3Client, BUCKET, FOLDER } = require('../server/utils/spaces');
const { PutObjectCommand } = require(path.join(__dirname, '..', 'server', 'node_modules', '@aws-sdk/client-s3'));

const prisma  = new PrismaClient();
const DRY_RUN = process.argv.includes('--dry-run');
const DOCX_MIME = 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
const SOURCE_DIR = path.join(process.env.HOME, 'Downloads', 'word doc');

// Map: local filename -> clean CDN filename (no timestamp - these files are fixed assets)
const FILES = [
  { local: 'Christmas Quiz Template.docx',  cdnName: 'ChristmasQuizTemplate.docx',  oldPrefix: 'ChristmasQuizTemplate_' },
  { local: 'Easter Quiz Template.docx',     cdnName: 'EasterQuizTemplate.docx',     oldPrefix: 'EasterQuizTemplate_' },
  { local: 'Football Quiz Template.docx',   cdnName: 'FootballQuizTemplate.docx',   oldPrefix: 'FootballQuizTemplate_' },
  { local: 'Halloween Quiz Template.docx',  cdnName: 'HalloweenQuizTemplate.docx',  oldPrefix: 'HalloweenQuizTemplate_' },
  { local: 'Spring Quiz Template.docx',     cdnName: 'SpringQuizTemplate.docx',     oldPrefix: 'SpringQuizTemplate_' },
  { local: 'Valentines Quiz Template.docx', cdnName: 'ValentinesQuizTemplate.docx', oldPrefix: 'ValentinesQuizTemplate_' },
];

async function uploadDirect(buffer, cdnName) {
  const key = `${FOLDER}/downloads/${cdnName}`;
  await s3Client.send(new PutObjectCommand({
    Bucket: BUCKET,
    Key: key,
    Body: buffer,
    ContentType: DOCX_MIME,
    ACL: 'public-read',
  }));
  return cdnName;
}

async function main() {
  console.log('[WordTemplates] Starting replacement' + (DRY_RUN ? ' (DRY RUN)' : ''));

  // Build old->new filename map by uploading each file
  const replacements = new Map(); // oldFilename -> newFilename

  for (const { local, cdnName, oldPrefix } of FILES) {
    const localPath = path.join(SOURCE_DIR, local);
    if (!fs.existsSync(localPath)) {
      console.error(`[WordTemplates] MISSING local file: ${local}`);
      continue;
    }

    if (DRY_RUN) {
      console.log(`[WordTemplates] DRY RUN: would upload ${local} -> ${cdnName}`);
      replacements.set(oldPrefix, cdnName);
      continue;
    }

    try {
      const buffer = fs.readFileSync(localPath);
      console.log(`[WordTemplates] Uploading ${local} (${(buffer.length / 1024 / 1024).toFixed(1)} MB) -> ${cdnName}`);
      await uploadDirect(buffer, cdnName);
      replacements.set(oldPrefix, cdnName);
      console.log(`[WordTemplates] Uploaded -> ${cdnName}`);
    } catch (err) {
      console.error(`[WordTemplates] ERROR uploading ${local}:`, err.message);
    }
  }

  if (replacements.size === 0) {
    console.error('[WordTemplates] Nothing uploaded, aborting DB update.');
    await prisma.$disconnect();
    return;
  }

  // Fetch all products that have a downloadFile containing a .docx
  const products = await prisma.product.findMany({
    where: { downloadFile: { contains: '.docx' } },
    select: { id: true, title: true, downloadFile: true },
  });

  console.log(`\n[WordTemplates] Checking ${products.length} products with .docx files...`);

  let updated = 0;

  for (const product of products) {
    let files;
    try {
      files = JSON.parse(product.downloadFile);
      if (!Array.isArray(files)) files = [product.downloadFile];
    } catch {
      files = [product.downloadFile];
    }

    let changed = false;
    const newFiles = files.map(f => {
      // Check if this file matches any of our old prefixes
      for (const [oldPrefix, newFilename] of replacements) {
        if (f.startsWith(oldPrefix)) {
          console.log(`[WordTemplates]   ${product.title}`);
          console.log(`[WordTemplates]     ${f} -> ${newFilename}`);
          changed = true;
          return newFilename;
        }
      }
      return f;
    });

    if (changed && !DRY_RUN) {
      await prisma.product.update({
        where: { id: product.id },
        data: { downloadFile: JSON.stringify(newFiles) },
      });
      updated++;
    } else if (changed && DRY_RUN) {
      updated++;
    }
  }

  console.log(`\n[WordTemplates] Done. ${updated} product(s) ${DRY_RUN ? 'would be' : 'were'} updated.`);
  await prisma.$disconnect();
}

main().catch(err => {
  console.error('[WordTemplates] Fatal:', err);
  process.exit(1);
});
