import { hexToBytes, sha256Hex } from "@helpers/crypto/hash";

export const ARTICLE_LOCK_ARGON2_OPTIONS = {
  iterations: 2,
  parallelism: 1,
  memorySize: 19456,
  hashLength: 32,
} as const;

export const createArticlePasswordSha = (password: string) =>
  sha256Hex(password);

export const articlePasswordShaToKey = (passwordSha: string) =>
  hexToBytes(passwordSha);
