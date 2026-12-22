import assert from "node:assert/strict";

import {
    generateVerificationToken,
    hashVerificationToken
} from "../utils/verificationToken.js";

const token1 = generateVerificationToken();
const token2 = generateVerificationToken();

assert.equal(token1.length, 64);

assert.match(token1, /^[a-f0-9]{64}$/);

console.log("PASS: Token format");

assert.notEqual(token1, token2);

console.log("PASS: Random token generation");

const hash1 = hashVerificationToken(token1);
const hash2 = hashVerificationToken(token1);

assert.equal(hash1.length, 64);

assert.equal(hash1, hash2);

assert.notEqual(token1, hash1);

console.log("PASS: Token hashing");

assert.notEqual(
    hashVerificationToken(token1),
    hashVerificationToken(token2)
);

console.log("PASS: Different token hashes");

console.log("ALL TOKEN TESTS PASSED");