import test from "node:test";
import assert from "node:assert/strict";
import { hashPassword,verifyPassword,createOpaqueToken,sha256 } from "../src/lib/crypto.js";
test("password hashes verify only matching password",async()=>{const h=await hashPassword("ExampleStrongPassword!123");assert.equal(await verifyPassword("ExampleStrongPassword!123",h),true);assert.equal(await verifyPassword("wrong-password",h),false);assert.notEqual(h,"ExampleStrongPassword!123")});
test("opaque tokens are random and should be stored as hashes",()=>{const a=createOpaqueToken(),b=createOpaqueToken();assert.notEqual(a,b);assert.equal(sha256(a).length,64);assert.notEqual(sha256(a),a)});
