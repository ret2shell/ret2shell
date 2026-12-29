import { argon2id } from "hash-wasm";

import { encryptChaCha20 } from "@helpers/crypto/chacha20";
import {
  ARTICLE_LOCK_ARGON2_OPTIONS,
  articlePasswordShaToKey,
  createArticlePasswordSha,
} from "@helpers/crypto/article-lock";

const getCrypto = () =>
  typeof globalThis !== "undefined" && typeof globalThis.crypto !== "undefined"
    ? globalThis.crypto
    : undefined;

const randomSalt = (length: number) => {
  const salt = new Uint8Array(length);
  const crypto = getCrypto();

  if (crypto?.getRandomValues) {
    crypto.getRandomValues(salt);
    return salt;
  }

  for (let i = 0; i < salt.length; i += 1) {
    salt[i] = Math.floor(Math.random() * 256) & 0xff;
  }

  return salt;
};

export const hashArticlePassword = async (password: string) => {
  const passwordSha = await createArticlePasswordSha(password);
  return argon2id({
    password: articlePasswordShaToKey(passwordSha),
    salt: randomSalt(16),
    ...ARTICLE_LOCK_ARGON2_OPTIONS,
    outputType: "encoded",
  });
};

export const encryptArticleContent = async (
  plaintext: string,
  password: string,
) => {
  const passwordSha = await createArticlePasswordSha(password);
  return encryptChaCha20(plaintext, articlePasswordShaToKey(passwordSha));
};
