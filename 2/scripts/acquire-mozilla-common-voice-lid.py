#!/usr/bin/env python3
"""Acquire CC0 Common Voice text and derive clearly labelled DATA-30 objectives.

Only exact DATA-30 tags are retained. Language/variant labels come from the
source lang field; syntax/cloze/continuation rows are machine-derived from the
same CC0 sentences and are never represented as expert annotation.
"""
from __future__ import annotations
import csv, hashlib, json, os, random, shutil, tarfile, sys
from pathlib import Path, PurePosixPath
from datetime import datetime, timezone

DATASET_ID="cmj8ddapc02c8mb07l6wyr882"
DATASET_URL="https://mozilladatacollective.com/datasets/"+DATASET_ID
REGISTRY=Path("2/data/source-corpus-intake/target-registry.json")
OUT=Path(os.environ.get("DATA30_ACQUISITION_DIR","2/.private-training-corpus/sources/mozilla-common-voice-lid"))
TASK_CAPS={
 "language-recognition":{"train":5000,"dev":500,"test":500},
 "regional-variant":{"train":3000,"dev":300,"test":300},
 "syntax":{"train":1000,"dev":200,"test":200},
 "comprehension":{"train":1000,"dev":200,"test":200},
 "generation":{"train":1000,"dev":200,"test":200},
}
RIGHTS_EVIDENCE="Mozilla Data Collective datasheet declares CC0-1.0; the dataset is text extracted from Common Voice scripted/spontaneous language projects."
def sha(data:bytes)->str:return hashlib.sha256(data).hexdigest()
def atomic_json(path:Path,value:object)->None:
 tmp=path.with_suffix(path.suffix+".tmp");tmp.write_text(json.dumps(value,ensure_ascii=False,indent=2)+"\n",encoding="utf-8");os.replace(tmp,path);os.chmod(path,0o600)
def extract_selected_tsv(archive:Path,target:Path)->None:
 selected=None
 with tarfile.open(archive,"r:gz") as tf:
  for member in tf.getmembers():
   name=PurePosixPath(member.name)
   if name.is_absolute() or ".." in name.parts or member.issym() or member.islnk():raise RuntimeError("Unsafe path/link in Common Voice archive")
   if member.isfile() and name.name=="mcv_text_lid.tsv":
    if selected is not None:raise RuntimeError("Multiple mcv_text_lid.tsv files in archive")
    selected=member
  if selected is None:raise RuntimeError("Archive does not contain mcv_text_lid.tsv")
  source=tf.extractfile(selected)
  if source is None:raise RuntimeError("Could not read mcv_text_lid.tsv")
  with target.open("wb") as dest:shutil.copyfileobj(source,dest,length=1024*1024)
 os.chmod(target,0o600)
def split_for_row(tag,row_id,source_split):
 return source_split
def build_record(task,tag,sentence,target,source_id,row_id,tsv_hash,split,review_status,kind,definition,annotation):
 body=(task+"\0"+tag+"\0"+row_id+"\0"+sentence+"\0"+target).encode("utf-8")
 return {"task":task,"sourceLanguageTag":tag,"targetLanguageTag":tag,"inputText":sentence,"targetText":target,
  "provenance":{"rightsBasis":"CC0-1.0","rightsEvidence":RIGHTS_EVIDENCE,"sourceUrl":DATASET_URL,"sourceLocale":tag,"sourceId":source_id,"documentId":row_id,"sha256":sha(body),"sourceFileSha256":tsv_hash,"split":split},
  "supervision":{"kind":kind,"reviewStatus":review_status,"definition":definition,"annotationSource":annotation}}
def reservoir(buckets,seen,rngs,key,record,cap):
 seen[key]+=1;bucket=buckets[key]
 if len(bucket)<cap:bucket.append(record)
 else:
  pick=rngs[key].randrange(seen[key])
  if pick<cap:bucket[pick]=record
def main():
 if not os.environ.get("MDC_API_KEY"):raise RuntimeError("Missing MDC_API_KEY secret; never commit or paste it.")
 if not REGISTRY.is_file():raise RuntimeError("DATA-30 target registry missing")
 from datacollective import download_dataset,get_dataset_details
 registry=json.loads(REGISTRY.read_text(encoding="utf-8"))
 if registry.get("requiredLanguageCount")!=30 or registry.get("requiredVariantCount")!=97:raise RuntimeError("Unexpected DATA-30 registry contract")
 exact_tags={tag for language in registry["languages"] for tag in language["targetVariantTags"]}
 base_tags={language["baseLanguage"] for language in registry["languages"]}
 regional_tags=exact_tags-base_tags
 OUT.mkdir(parents=True,exist_ok=True);os.chmod(OUT,0o700)
 downloads=OUT/"downloads";downloads.mkdir(exist_ok=True,mode=0o700);os.environ["MDC_DOWNLOAD_PATH"]=str(downloads.resolve())
 details=get_dataset_details(DATASET_ID)
 license_code=getattr(details,"licenseAbbreviation",None) or details.get("licenseAbbreviation")
 if license_code!="CC0-1.0":raise RuntimeError("MDC license mismatch; expected CC0-1.0, got "+repr(license_code))
 archive=Path(download_dataset(DATASET_ID,download_directory=str(downloads),show_progress=False,enable_logging=True,max_download_attempts=8))
 if not archive.is_file() or archive.stat().st_size<=0:raise RuntimeError("MDC SDK returned empty/missing archive")
 archive_hash=sha(archive.read_bytes());tsv=OUT/"mcv_text_lid.tsv";extract_selected_tsv(archive,tsv);tsv_hash=sha(tsv.read_bytes())
 keys=[(task,tag,split) for task in TASK_CAPS for tag in exact_tags for split in ("train","dev","test")]
 buckets={key:[] for key in keys};seen={key:0 for key in keys};rngs={key:random.Random("DATA30-MCV:"+":".join(key)) for key in keys}
 required={"id","sentence","lang","style","split"}
 with tsv.open("r",encoding="utf-8",newline="") as stream:
  reader=csv.DictReader(stream,delimiter="\t")
  if not reader.fieldnames or not required.issubset(set(reader.fieldnames)):raise RuntimeError("Unexpected Common Voice TSV schema: "+repr(reader.fieldnames))
  for row in reader:
   tag=(row.get("lang") or "").strip();split=(row.get("split") or "").strip();sentence=(row.get("sentence") or "").strip();row_id=(row.get("id") or "").strip()
   if tag not in exact_tags or split not in ("train","dev","test") or not sentence or not row_id:continue
   # Source-provided language label: genuine supervision for recognition.
   key=("language-recognition",tag,split)
   record=build_record("language-recognition",tag,sentence,tag,DATASET_ID,row_id,tsv_hash,split,"source-annotated","language-label","The dataset-provided lang field labels this sentence.","mcv_text_lid.tsv: lang column")
   reservoir(buckets,seen,rngs,key,record,TASK_CAPS[key[0]][split])
   # Regional/script variant only when the exact source tag is a registered non-base DATA-30 tag.
   if tag in regional_tags:
    key=("regional-variant",tag,split)
    record=build_record("regional-variant",tag,sentence,tag,DATASET_ID,row_id,tsv_hash,split,"source-annotated","regional-attestation","The source lang field exactly matches a registered non-base DATA-30 tag; this is not inferred from the base language.","mcv_text_lid.tsv: exact lang column")
    reservoir(buckets,seen,rngs,key,record,TASK_CAPS[key[0]][split])
   words=sentence.split()
   if len(words)<4:continue
   # Machine-derived syntax objective: recover original token order from a deterministic shuffle.
   shuffled=words[:];random.Random("DATA30-SYNTAX:"+tag+":"+row_id).shuffle(shuffled)
   if shuffled==words:shuffled=words[1:]+words[:1]
   key=("syntax",tag,split)
   record=build_record("syntax",tag," ".join(shuffled)," ".join(words),DATASET_ID,row_id,tsv_hash,split,"machine-derived","shuffled-token-order-recovery-proxy","Recover the original token order from a shuffled version of the same CC0 sentence; weak proxy, not syntactic annotation.","Deterministic token permutation of mcv_text_lid.tsv sentence")
   reservoir(buckets,seen,rngs,key,record,TASK_CAPS[key[0]][split])
   # Machine-derived cloze objective: predict a source token hidden in its sentence.
   masked_index=int(hashlib.sha256(("DATA30-CLOZE:"+tag+":"+row_id).encode()).hexdigest()[:8],16)%len(words)
   answer=words[masked_index];masked=words[:];masked[masked_index]="[MASK]"
   key=("comprehension",tag,split)
   record=build_record("comprehension",tag," ".join(masked),answer,DATASET_ID,row_id,tsv_hash,split,"machine-derived","single-token-cloze-proxy","Recover one hidden token from its original CC0 sentence; weak cloze objective, not expert comprehension QA.","Deterministic mask of mcv_text_lid.tsv sentence")
   reservoir(buckets,seen,rngs,key,record,TASK_CAPS[key[0]][split])
   # Machine-derived autoregressive continuation objective.
   cut=max(2,min(len(words)-1,int(len(words)*0.65)))
   key=("generation",tag,split)
   record=build_record("generation",tag," ".join(words[:cut])," ".join(words[cut:]),DATASET_ID,row_id,tsv_hash,split,"machine-derived","within-sentence-continuation","Predict the suffix of the same CC0 sentence from its prefix; this is text continuation, not discourse generation.","Deterministic prefix/suffix split of mcv_text_lid.tsv sentence")
   reservoir(buckets,seen,rngs,key,record,TASK_CAPS[key[0]][split])
 totals={};coverage={}
 for split in ("train","dev","test"):
  rows=[]
  for task in TASK_CAPS:
   for tag in sorted(exact_tags):
    key=(task,tag,split);rows.extend(buckets[key])
    coverage.setdefault(task,{}).setdefault(tag,{})[split]={"availableRows":seen[key],"selectedRows":len(buckets[key])}
  target=OUT/(split+".jsonl");target.write_text("\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in rows)+("\n" if rows else ""),encoding="utf-8");os.chmod(target,0o600)
  totals[split]={"totalRows":len(rows),"byTask":{task:sum(len(buckets[(task,tag,split)]) for tag in exact_tags) for task in TASK_CAPS}}
 manifest={"dataset":"Mozilla Common Voice Text Language Identification dataset","datasetId":DATASET_ID,"datasetUrl":DATASET_URL,"license":"CC0-1.0","licenseVerifiedByMdcApi":license_code,"archive":{"name":archive.name,"bytes":archive.stat().st_size,"sha256":archive_hash},"sourceTsv":{"bytes":tsv.stat().st_size,"sha256":tsv_hash},"sourceDescription":"19 million sentences from more than 300 languages, Common Voice scripted v23 and spontaneous v1.","acquiredAt":datetime.now(timezone.utc).isoformat(),"exactData30TagsRetained":sorted(exact_tags),"regionalTagsWithSourceRows":sorted(tag for tag in regional_tags if any(seen[("regional-variant",tag,s)] for s in ("train","dev","test"))),"taskCaps":TASK_CAPS,"coverageByTaskTagAndSplit":coverage,"selectedRowsBySplit":totals,"rights":"CC0-1.0","limitations":["Only exact source lang values matching the 97 DATA-30 tags are retained.","Regional-variant examples require an exact non-base tag; no region is inferred from base language.","Syntax, cloze and generation examples are machine-derived weak objectives from CC0 sentences, not gold annotation.","Context/discourse is not supervised by this dataset.","Source train/dev/test splits are preserved."]}
 atomic_json(OUT/"MCV-LID-MANIFEST.json",manifest)
 print(json.dumps({"status":"ACQUIRED_CC0_AND_DERIVED_OBJECTIVES","archiveBytes":archive.stat().st_size,"selectedRowsBySplit":totals,"tasks":{t:totals["train"]["byTask"][t] for t in TASK_CAPS},"regionalTagsWithSourceRows":len(manifest["regionalTagsWithSourceRows"]),"outputDirectory":str(OUT)},ensure_ascii=False,indent=2))
if __name__=="__main__":
 try:main()
 except Exception as exc:print("COMMON VOICE CC0 ACQUISITION FAILED: "+str(exc),file=sys.stderr);raise
