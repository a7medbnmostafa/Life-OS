// Path-alias shim for tests: maps "@/..." -> "<root>/src/..." so source
// modules that use the TypeScript path alias can be required directly in Node.
"use strict";

const path = require("path");
const Module = require("module");

const root = path.resolve(__dirname, "..");
const src = path.join(root, "src");

const originalResolve = Module._resolveFilename;

Module._resolveFilename = function (request, ...args) {
  if (request.startsWith("@/")) {
    const mapped = path.join(src, request.slice(2));
    // Try the mapped path with TS/JS resolution by delegating to the original
    // resolver on the mapped request.
    return originalResolve.call(this, mapped, ...args);
  }
  return originalResolve.call(this, request, ...args);
};
