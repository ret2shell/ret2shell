import { argon2Verify } from "hash-wasm";

import { decryptChaCha20 } from "@helpers/crypto/chacha20";
import {
  articlePasswordShaToKey,
  createArticlePasswordSha,
} from "@helpers/crypto/article-lock";

export const verifyArticlePasswordSha = async (
  passwordSha: string,
  passwordHash: string,
) =>
  argon2Verify({
    password: articlePasswordShaToKey(passwordSha),
    hash: passwordHash,
  });

export const verifyArticlePassword = async (
  password: string,
  passwordHash: string,
) => {
  const passwordSha = await createArticlePasswordSha(password);
  const matched = await verifyArticlePasswordSha(passwordSha, passwordHash);
  return { matched, passwordSha };
};

export const decryptArticleContentWithPasswordSha = async (
  serialized: string,
  passwordSha: string,
) => decryptChaCha20(serialized, articlePasswordShaToKey(passwordSha));
