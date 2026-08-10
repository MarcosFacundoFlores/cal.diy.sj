#!/usr/bin/env node
// Wrapper script for the enum generator that ensures correct path resolution
// regardless of the current working directory (e.g., running prisma from repo root).
// Prisma resolves providers starting with "./" relative to the schema file directory.
// Force CommonJS: this file is loaded via `require()`, but ts-node's module-type
// auto-detection can default new-enough TypeScript versions to "NodeNext" here,
// which then fails validation because moduleResolution isn't set to match.
require("ts-node").register({
  transpileOnly: true,
  compilerOptions: { module: "CommonJS", moduleResolution: "Node10" },
});
require("./enum-generator.ts");
