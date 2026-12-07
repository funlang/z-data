// Copyright (c) 2021-2026 Zhang Weidong <zwd@funlang.org>
// SPDX-License-Identifier: MIT
//
// meta.mjs: single source for version and size facts used by the ontology
// projections. z-data's version comes from package.json; the size comes from
// the shipped minified build, never from a hand-written string.

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));

export const ZDATA_VERSION = pkg.version;

const MIN_FILE = path.join(ROOT, "dist", "z-data.min.js");
export const ZDATA_MIN_BYTES = fs.existsSync(MIN_FILE) ? fs.statSync(MIN_FILE).size : 0;
export const ZDATA_SIZE_KB = ZDATA_MIN_BYTES ? Math.max(1, Math.round(ZDATA_MIN_BYTES / 1024)) : 0;
export const SIZE_LABEL = ZDATA_SIZE_KB ? `~${ZDATA_SIZE_KB} KB` : "small";
