#!/usr/bin/env python3
"""Acquire three small, datasheet-verified Mozilla Data Collective CC0 text corpora.

Temporary acquisition housekeeping: allow the current workflow to free a stale WDQS runner.

Datasets are admitted only after the public MDC API reports CC0-1.0 and their
datasheets establish public-domain/CC0 rights for the underlying text. Derived
continuation/context/fact examples are marked machine-derived, never gold.
"""
from __future__ import annotations
import csv, hashlib, json, os, re, shutil, tarfile
from collections import defaultdict
from datetime import datetime, timezone
from pathlib import Path, PurePosixPath
from datacollective import download_dataset, get_dataset_details

OUT=Path(os.environ.get("DATA30_ACQUISITION_DIR","2/.private-training-corpus/sources/mcd-cc0-text"))
DATASETS={
 "finance-es":{
  "id":"cmm3gntdp00jymn07zjetwkyy","name":"Finance Sentences - North American Spanish","language":"es","locale":"es-US",
  "url":"https://mozilladatacollective.com/datasets/cmm3gntdp00jymn07zjetwkyy",
  "rights":"MDC datasheet declares CC0-1.0 and describes a public-domain corpus extracted from US federal government domains.",
  "expected":"finance"
 },
 "polish-pd":{
  "id":"cmm0nm2ua000eo007qs4r3m8q","name":"Polish Public Domain 20th Century Literature Text Corpus","language":"pl","locale":"pl",
  "url":"https://mozilladatacollective.com/datasets/cmm0nm2ua000eo007qs4r3m8q",
  "rights":"MDC datasheet declares CC0-1.0 and states every included work is public domain under Polish law; each file carries Public Domain front matter.",
  "expected":"polish"
 },
 "world-factbook":{
  "id":"cmll4w0ln00nemn07axe7mj09","name":"World Factbook (JSON)","language":"en","locale":"en",
  "url":"https://mozilladatacollective.com/datasets/cmll4w0ln00nemn07axe7mj09",
  "rights":"MDC datasheet declares CC0-1.0 and identifies the underlying CIA World Factbook as US Government public-domain work.",
  "expected":"factbook"
 }
}
def sha(data:bytes)->str: return hashlib.sha256(data).hexdigest()
def split_for(key:str)->str:
 n=int(hashlib.sha256(("DATA30-MDC-CC0-SPLIT-v1:"+key).encode()).hexdigest()[:8],16)%100
 return "train" if n<90 else ("dev" if n<95 else "test")
def safe_extract(archive:Path,dest:Path)->None:
 dest.mkdir(parents=True,exist_ok=True)
 with tarfile.open(archive,"r:gz") as tf:
  for member in tf.getmembers():
   p=PurePosixPath(member.name)
   if p.is_absolute() or ".." in p.parts or member.issym() or member.islnk():
    raise RuntimeError("Unsafe path/link in MDC archive: "+member.name)
  tf.extractall(dest,filter="data")
def walk_files(root:Path):
 for p in root.rglob("*"):
  if p.is_file() and not p.is_symlink(): yield p
def row(task,lang,text,target,source_id,doc_id,source_url,rights,source_hash,split,kind,annotation,source_locale):
 body=(doc_id+"\0"+text+"\0"+target).encode()
 return {"task":task,"sourceLanguageTag":lang,"targetLanguageTag":lang,"inputText":text,"targetText":target,
  "provenance":{"rightsBasis":"CC0-1.0","rightsEvidence":rights,"sourceUrl":source_url,"sourceLocale":source_locale,"sourceId":source_id,"documentId":doc_id,"sha256":sha(body),"sourceFileSha256":source_hash,"split":split},
  "supervision":{"kind":kind,"reviewStatus":"machine-derived","definition":"Deterministic task example derived from source text/data; not human annotation or gold.","annotationSource":annotation}}
def load_finance(root:Path,meta:dict,archive_hash:str,groups:dict,counts:dict):
 tsv=next((p for p in walk_files(root) if p.name=="corpus.tsv"),None)
 if not tsv: raise RuntimeError("Finance archive missing corpus.tsv")
 file_hash=sha(tsv.read_bytes())
 by_doc=defaultdict(list)
 with tsv.open(encoding="utf-8",newline="") as f:
  for r in csv.DictReader(f,delimiter="\t"):
   sent=(r.get("sentence") or "").strip();doc=(r.get("file_hash") or "").strip()
   if sent and doc: by_doc[doc].append((int(r.get("sentence_number") or 0),sent))
 for doc,items in by_doc.items():
  items.sort();split=split_for("finance:"+doc)
  for (n,a),(m,b) in zip(items,items[1:]):
   if len(a)<8 or len(b)<8: continue
   for task in ("generation","context"):
    groups[split].append(row(task,"es",a,b,meta["id"],doc,meta["url"],meta["rights"],file_hash,split,"adjacent-sentence-continuation", "corpus.tsv sentence order within source file_hash",meta["locale"]))
 counts["finance-es"]={"sourceDocuments":len(by_doc),"adjacentPairs":sum(max(0,len(v)-1) for v in by_doc.values()),"sourceFileSha256":file_hash}
def load_polish(root:Path,meta:dict,archive_hash:str,groups:dict,counts:dict):
 files=[p for p in walk_files(root) if p.suffix.lower()==".txt"]
 docs=0;examples=0
 for p in files:
  raw=p.read_text(encoding="utf-8",errors="strict")
  if not raw.startswith("---"): continue
  end=raw.find("\n---",3)
  if end<0: continue
  front=raw[3:end]
  def field(k):
   m=re.search(r"(?m)^"+re.escape(k)+r":\s*[\"']?(.+?)[\"']?\s*$",front)
   return m.group(1).strip() if m else ""
  if field("lang")!="pl" or field("license").lower()!="public domain": continue
  title=field("title") or p.stem;source=field("source") or meta["url"]
  text=raw[end+4:].strip(); paragraphs=[re.sub(r"\s+"," ",x).strip() for x in re.split(r"\n\s*\n",text) if len(x.strip())>80]
  if len(paragraphs)<2: continue
  doc_id=field("title") or p.stem;file_hash=sha(raw.encode());split=split_for("polish:"+doc_id)
  for i in range(len(paragraphs)-1):
   a,b=paragraphs[i],paragraphs[i+1]
   groups[split].append(row("generation","pl",a,b,meta["id"],doc_id,source,meta["rights"],file_hash,split,"paragraph-continuation","adjacent paragraphs from a source public-domain work",meta["locale"]))
   examples+=1
  docs+=1
 counts["polish-pd"]={"sourceDocuments":docs,"continuationPairs":examples}
def flatten(obj,prefix=""):
 if isinstance(obj,dict):
  for k,v in obj.items():
   if str(k).lower() in {"media","images","flag","map","image"}: continue
   yield from flatten(v,(prefix+"."+str(k)).strip("."))
 elif isinstance(obj,list):
  for i,v in enumerate(obj[:100]): yield from flatten(v,prefix+"["+str(i)+"]")
 elif isinstance(obj,(str,int,float)) and str(obj).strip() and len(str(obj))<=1200:
  yield prefix,str(obj)
def load_factbook(root:Path,meta:dict,archive_hash:str,groups:dict,counts:dict):
 files=[p for p in walk_files(root) if p.suffix.lower()==".json"]
 docs=0;facts=0
 for p in files:
  try: data=json.loads(p.read_text(encoding="utf-8"))
  except Exception: continue
  if not isinstance(data,dict): continue
  # Prefer the standard text-only tree; skip the raw web cache and media-heavy payloads.
  if "raw-cache" in str(p).lower(): continue
  doc=p.stem;name=data.get("name") or data.get("country") or doc
  file_hash=sha(p.read_bytes());split=split_for("factbook:"+doc);count=0
  for key,value in flatten(data):
   if not key or key in {"name","country"}: continue
   inp=json.dumps({"country":str(name),"field":key},ensure_ascii=False,separators=(",",":"))
   tgt=json.dumps({"value":value},ensure_ascii=False,separators=(",",":"))
   groups[split].append(row("semantics","en",inp,tgt,meta["id"],doc,meta["url"],meta["rights"],file_hash,split,"structured-fact-relation","World Factbook JSON field/value record",meta["locale"]))
   count+=1
  if count: docs+=1;facts+=count
 counts["world-factbook"]={"sourceDocuments":docs,"structuredFacts":facts}
def main():
 if not os.environ.get("MDC_API_KEY"): raise RuntimeError("MDC_API_KEY secret is required; never paste or commit the key.")
 OUT.mkdir(parents=True,exist_ok=True);os.chmod(OUT,0o700)
 downloads=OUT/"downloads";downloads.mkdir(exist_ok=True,mode=0o700)
 extracted=OUT/"extracted";extracted.mkdir(exist_ok=True,mode=0o700)
 groups={"train":[],"dev":[],"test":[]};counts={}
 for key,meta in DATASETS.items():
  details=get_dataset_details(meta["id"])
  license_code=getattr(details,"licenseAbbreviation",None) or details.get("licenseAbbreviation")
  if license_code!="CC0-1.0": raise RuntimeError(meta["name"]+" license mismatch: "+repr(license_code))
  archive=Path(download_dataset(meta["id"],download_directory=str(downloads),show_progress=False,enable_logging=True,max_download_attempts=8))
  if not archive.is_file() or archive.stat().st_size==0: raise RuntimeError("Empty MDC archive: "+meta["name"])
  archive_hash=sha(archive.read_bytes());root=extracted/key;safe_extract(archive,root)
  if meta["expected"]=="finance": load_finance(root,meta,archive_hash,groups,counts)
  elif meta["expected"]=="polish": load_polish(root,meta,archive_hash,groups,counts)
  else: load_factbook(root,meta,archive_hash,groups,counts)
  counts[key]["datasetId"]=meta["id"];counts[key]["archiveBytes"]=archive.stat().st_size;counts[key]["archiveSha256"]=archive_hash
  counts[key]["licenseVerifiedByMdcApi"]=license_code
 totals={}
 for split in ("train","dev","test"):
  body="\n".join(json.dumps(x,ensure_ascii=False,separators=(",",":")) for x in groups[split])+("\n" if groups[split] else "")
  path=OUT/(split+".jsonl");path.write_text(body,encoding="utf-8");os.chmod(path,0o600)
  totals[split]={"rows":len(groups[split]),"sha256":sha(body.encode())}
 manifest={"status":"ACQUIRED_CC0_TEXT_CORPORA_DERIVED_EXAMPLES","acquiredAt":datetime.now(timezone.utc).isoformat(),"datasets":counts,"splitTotals":totals,"supervision":"machine-derived from verified CC0/public-domain source text and structured facts","limitations":["No source-derived expert labels are claimed.","Finance sentences supervise adjacent-sentence continuation only; the source datasheet warns some units may be titles/fragments.","Polish literary works are source public-domain under Polish law and CC0; paragraph continuation is machine-derived.","World Factbook rows are structured field/value relations, not general contextual comprehension.","All splits are grouped by source document to prevent leakage."]}
 (OUT/"MCD-CC0-TEXT-MANIFEST.json").write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
 print(json.dumps({"status":manifest["status"],"datasets":counts,"splitTotals":totals,"output":str(OUT)},ensure_ascii=False,indent=2))
if __name__=="__main__": main()
