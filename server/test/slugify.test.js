import test from "node:test";
import assert from "node:assert/strict";
import { slugify } from "../src/lib/slugify.js";
test("slugify normalizes names",()=>{assert.equal(slugify("Salon & Beauty Studio"),"salon-beauty-studio");assert.equal(slugify("  Café Royale  "),"cafe-royale");assert.equal(slugify("!!!"),"salon")});
