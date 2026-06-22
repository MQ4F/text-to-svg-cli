#!/usr/bin/env node

import { mkdirSync, writeFileSync } from "node:fs";
import { basename, join } from "node:path";

import { confirm, input } from "@inquirer/prompts";
import TextToSVG from "text-to-svg";

/** @typedef {{ fontSize: number, anchor: string, attributes: { fill: string, stroke: string } }} SvgOptions */

/** @type {SvgOptions} */
const SVG_OPTIONS = {
  fontSize: 72,
  anchor: "top",
  attributes: { fill: "currentColor", stroke: "none" },
};

const FONT_PATTERN = /\.(ttf|otf|woff2?)$/i;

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
 * Collects one or more non-empty text strings from the user via interactive prompts.
 * Loops until the user declines to add another entry.
 *
 * @returns {Promise<string[]>} Array of at least one text string
 */
async function collectTexts() {
  const texts = await input({
    message: `Textlist: `,
    validate: (value) => value.trim().length > 0 || "Text cannot be empty",
  });

  return texts
    .split(/[,\n]/)
    .map((t) => t.trim())
    .filter((t) => t.length > 0);
}

/**
 * Generates an SVG file for each provided text using the given font.
 * Files are written to the output directory as `<sanitized-text>.svg`.
 *
 * @param {string[]} texts - List of texts to render
 * @param {string} fontPath - Absolute path to the font file
 * @param {string} outputDir - Directory where SVG files will be written
 * @returns {void}
 * @throws {Error} If the font file cannot be loaded or SVG cannot be written
 */
function generateSvgFiles(texts, fontPath, outputDir) {
  mkdirSync(outputDir, { recursive: true });

  const textToSVG = TextToSVG.loadSync(fontPath);

  console.log("");
  for (let i = 0; i < texts.length; i++) {
    const text = texts[i];
    const svg = textToSVG.getSVG(text, SVG_OPTIONS);
    const filename = `${sanitizeFilename(text, i)}.svg`;
    const outPath = join(outputDir, filename);
    writeFileSync(outPath, svg, "utf8");
    console.log(`  ✔ ${filename}  ${outPath}`);
  }
}

/**
 * Entry point. Runs the interactive CLI:
 * 1. File picker to select a font
 * 2. Repeated text input prompts
 * 3. Output directory prompt
 * 4. SVG generation
 *
 * @returns {Promise<void>}
 */
async function main() {
  const { fileSelector } = await import("inquirer-file-selector");

  console.log("\n  font-to-svg  convert text to SVG using any font\n");

  const fontFile = await fileSelector({
    message: "Select a font file:",
    type: "file",
    pageSize: 15,
    filter: (file) => file.isDirectory || FONT_PATTERN.test(file.name),
  });

  const fontPath = fontFile.path;
  console.log(`  Font: ${basename(fontPath)}\n`);

  const texts = await collectTexts();

  const outputDir = await input({
    message: "Output directory:",
    default: process.cwd(),
  });

  generateSvgFiles(texts, fontPath, outputDir);

  console.log(`\n  Done! ${texts.length} SVG(s) written to ${outputDir}\n`);
}

main().catch((err) => {
  console.error(`\n  Error: ${err.message}\n`);
  process.exit(1);
});
