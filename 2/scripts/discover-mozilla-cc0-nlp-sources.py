#!/usr/bin/env python3
"""Inventory public Mozilla Data Collective NLP datasets declared CC0-1.0.

This is discovery only: no dataset payload is downloaded or admitted to training.
Each candidate still requires inspection of its datasheet and underlying-source
rights before a separate acquisition/importer may consume it.
"""
from __future__ import annotations
import json
import os
from pathlib import Path
from datetime import datetime, timezone

REGISTRY=Path("2/data/source-corpus-intake/target-registry.json")
OUT=Path(os.environ.get("DATA30_ACQUISITION_DIR","2/.private-training-corpus/source-discovery/mozilla-cc0-nlp"))
ALIASES={"eng":"en","zho":"zh","chi":"zh","spa":"es","fra":"fr","fre":"fr","deu":"de","ger":"de","rus":"ru","jpn":"ja","por":"pt","ita":"it","ara":"ar","kor":"ko","nld":"nl","dut":"nl","hin":"hi","ben":"bn","urd":"ur","tur":"tr","pol":"pl","swe":"sv","fas":"fa","per":"fa","ind":"id","vie":"vi","ell":"el","gre":"el","heb":"he","ukr":"uk","ron":"ro","rum":"ro","ces":"cs","cze":"cs","tha":"th","dan":"da","nor":"no","tam":"ta"}
def plain(obj):
    if hasattr(obj,"model_dump"): return obj.model_dump(mode="json")
    if hasattr(obj,"dict"): return obj.dict()
    if isinstance(obj,dict): return obj
    return {k:getattr(obj,k) for k in dir(obj) if not k.startswith("_") and not callable(getattr(obj,k,None))}
def main():
    if not REGISTRY.is_file(): raise RuntimeError("DATA-30 registry missing")
    registry=json.loads(REGISTRY.read_text(encoding="utf-8"))
    tags={t for lang in registry["languages"] for t in lang["targetVariantTags"]}
    bases={x["baseLanguage"] for x in registry["languages"]}
    from datacollective import list_datasets
    candidates=[];page_number=1;total=None
    while total is None or len(candidates)<total:
        page=list_datasets(results_per_page=100,page_number=page_number,task="NLP",license_abbr="CC0-1.0",pricing="free")
        payload=plain(page);items=payload.get("items") or payload.get("datasets") or []
        if total is None: total=payload.get("total",len(items))
        if not items: break
        for raw in items:
            item=plain(raw)
            locale=item.get("locale") or ""
            locales=locale if isinstance(locale,list) else [locale]
            matched_tags=set();matched_bases=set()
            for value in locales:
                value=str(value).strip()
                if value in tags: matched_tags.add(value)
                base=ALIASES.get(value.lower(),value.split("-")[0].lower())
                if base in bases: matched_bases.add(base)
            if not matched_tags and not matched_bases: continue
            candidates.append({
                "datasetId":item.get("id"),
                "name":item.get("name"),
                "locale":locales,
                "matchedExactData30Tags":sorted(matched_tags),
                "matchedBaseLanguages":sorted(matched_bases),
                "licenseAbbreviation":item.get("licenseAbbreviation"),
                "format":item.get("format"),
                "task":item.get("task"),
                "shortDescription":item.get("shortDescription"),
                "longDescription":item.get("longDescription"),
                "datasheetUrl":"https://mozilladatacollective.com/datasets/"+str(item.get("id") or ""),
                "discoveryOnly":True,
                "admissionStatus":"CANDIDATE_REQUIRES_DATASHEET_AND_UNDERLYING_TEXT_RIGHTS_REVIEW"
            })
        page_number+=1
    OUT.mkdir(parents=True,exist_ok=True)
    OUT.chmod(0o700)
    manifest={
      "catalog":"Mozilla Data Collective public dataset catalog",
      "catalogApi":"official datacollective.list_datasets",
      "filter":{"task":"NLP","licenseAbbreviation":"CC0-1.0","pricing":"free"},
      "discoveredAt":datetime.now(timezone.utc).isoformat(),
      "catalogTotalReported":total,
      "candidateCount":len(candidates),
      "candidates":candidates,
      "limitations":[
        "This inventory is discovery metadata only; no source payloads are downloaded.",
        "The dataset-level CC0 declaration must be checked against the datasheet and any underlying-source rights.",
        "No candidate is admitted to training until an acquisition script verifies CC0-1.0 and source provenance.",
        "Exact regional tags are retained only when the catalog locale equals a DATA-30 tag; base-language matching does not create a regional tag."
      ]
    }
    path=OUT/"MDC-CC0-NLP-CANDIDATES.json"
    path.write_text(json.dumps(manifest,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print(json.dumps({"status":"CC0_CANDIDATES_INVENTORIED_NOT_ADMITTED","catalogTotalReported":total,"candidateCount":len(candidates),"output":str(path)},ensure_ascii=False,indent=2))
if __name__=="__main__": main()
