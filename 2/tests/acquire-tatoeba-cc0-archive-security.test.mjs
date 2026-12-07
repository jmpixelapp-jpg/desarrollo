import test from "node:test";
import assert from "node:assert/strict";
import { validateTatoebaArchiveListing } from "../scripts/acquire-tatoeba-cc0-original-sentences.mjs";

test("accepts the one expected regular Tatoeba CC0 export",()=>{
 assert.equal(validateTatoebaArchiveListing(
  "sentences_CC0.csv\n",
  "-rw-r--r-- user/group 123 2026-12-07 00:00 sentences_CC0.csv\n"
 ),true);
});

test("rejects a symlink even when its archive name matches",()=>{
 assert.throws(()=>validateTatoebaArchiveListing(
  "sentences_CC0.csv\n",
  "lrwxrwxrwx user/group 0 2026-12-07 00:00 sentences_CC0.csv -> /etc/passwd\n"
 ),/archivo regular/u);
});

test("rejects a hardlink even when its archive name matches",()=>{
 assert.throws(()=>validateTatoebaArchiveListing(
  "sentences_CC0.csv\n",
  "hrw-r--r-- user/group 0 2026-12-07 00:00 sentences_CC0.csv link to other.csv\n"
 ),/archivo regular/u);
});

test("rejects special files and additional archive entries",()=>{
 assert.throws(()=>validateTatoebaArchiveListing(
  "sentences_CC0.csv\n",
  "prw-r--r-- user/group 0 2026-12-07 00:00 sentences_CC0.csv\n"
 ),/archivo regular/u);
 assert.throws(()=>validateTatoebaArchiveListing(
  "sentences_CC0.csv\nextra.txt\n",
  "-rw-r--r-- user/group 123 2026-12-07 00:00 sentences_CC0.csv\n"
 ),/exclusivamente/u);
});
