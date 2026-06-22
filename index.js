#!/usr/bin/env node

import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { input } from "@inquirer/prompts";
import TextToSVG from "text-to-svg";

/** @typedef {{ fontSize: number, anchor: string, attributes: { fill: string, stroke: string } }} SvgOptions */

/** @type {SvgOptions} */
const SVG_OPTIONS = {
  fontSize: 72,
  anchor: "top",
  attributes: { fill: "currentColor", stroke: "none" },
};

const FONT_PATH = join(import.meta.dirname, "assets", "hasenfont.otf");

/**
 * Sanitizes a text string into a safe filename (no extension).
 * Replaces non-alphanumeric characters with underscores, collapses runs,
 * trims leading/trailing underscores, and truncates to 64 characters.
 *
 * @param {string} text - Raw text to sanitize
 * @param {number} index - Fallback index used when sanitized result is empty
 * @returns {string} Safe filename without extension
 */
function sanitizeFilename(text, index) {
  const sanitized = text
    .replace(/[^a-zA-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 64);
  return sanitized || `text_${index}`;
}

/**
 * Collects one or more non-empty text strings from a comma- or newline-separated prompt.
 *
 * @returns {Promise<string[]>} Array of at least one text string
 */
async function collectTexts() {
  const raw = await input({
    message: "Namen (mit Beistrich getrennt):",
    validate: (value) => value.trim().length > 0 || "Text cannot be empty",
  });

  return [
    ...new Set(
      raw
        .split(/[,\n]/)
        .map((t) => t.trim())
        .filter((t) => t.length > 0),
    ),
  ];
}

/**
 * Generates an SVG file for each provided text using the bundled font.
 * Files are written to the output directory as `<sanitized-text>.svg`.
 *
 * @param {string[]} texts - List of texts to render
 * @param {string} outputDir - Directory where SVG files will be written
 * @returns {void}
 * @throws {Error} If the font cannot be loaded or a file cannot be written
 */
function generateSvgFiles(texts, outputDir) {
  mkdirSync(outputDir, { recursive: true });

  const textToSVG = TextToSVG.loadSync(FONT_PATH);

  console.log("");
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i];
    const svg = textToSVG.getSVG(text.toUpperCase(), SVG_OPTIONS);
    const filename = `${sanitizeFilename(text.toLowerCase(), i)}.svg`;
    const outPath = join(outputDir, filename);
    writeFileSync(outPath, svg, "utf8");
    console.log(`  ✔ ${filename}  ${outPath}`);
  }
}

/**
 * Entry point. Runs the interactive CLI:
 * 1. Collect comma/newline-separated texts
 * 2. Prompt for output directory
 * 3. Render each text to SVG using the bundled font
 *
 * @returns {Promise<void>}
 */
async function main() {
  console.log("\n  Hasenparty Text Generator\n");

  const texts = await collectTexts();

  const outputDir = await input({
    message: "Wo hi soi der spaß?:",
    default: process.cwd(),
  });

  generateSvgFiles(texts, outputDir);

  console.log(
    `\n  Fertig samma! ${texts.length} SVG(s) gspeichert unter ${outputDir}\n`,
  );
}

main().catch((err) => {
  console.error(`\n  Fehla: ${err.message}\n`);
  process.exit(1);
});
