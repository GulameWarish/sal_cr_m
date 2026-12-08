import { createHash, randomBytes, scrypt as scryptCallback, timingSafeEqual } from "node:crypto";
import { promisify } from "node:util";
const scrypt = promisify(scryptCallback);
export const sha256 = (value) => createHash("sha256").update(value).digest("hex");
export const createOpaqueToken = () => randomBytes(32).toString("base64url");
export async function hashPassword(password) {
 const salt=randomBytes(16).toString("hex");
 const result=await scrypt(password,salt,64);
 return `scrypt$${salt}$${Buffer.from(result).toString("hex")}`;
}
export async function verifyPassword(password,encoded) {
 const [algorithm,salt,digest]=String(encoded).split("$");
 if(algorithm!=="scrypt"||!salt||!digest)return false;
 const expected=Buffer.from(digest,"hex");
 const actual=Buffer.from(await scrypt(password,salt,expected.length));
 return expected.length===actual.length&&timingSafeEqual(expected,actual);
}
