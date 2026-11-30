#!/usr/bin/env python3
"""
Build the clinician review queue for the MedLab X-ray library from NIH ChestX-ray14.

Picks candidate images for each finding MedLab teaches, about 3x the launch target, so a clinician
can approve the best ones. Uses NIH's labels (report-derived, noisy) and NIH's radiologist bounding
boxes where they exist. The clinician's decision becomes the label of record.

Input  (default ./nih_chest_xray):
  Data_Entry_2017_v2020.csv, BBox_List_2017.csv, archives/images_0XX.tar.gz
Output (default ./nih_chest_xray/review):
  images/<image>.png     the candidate images, extracted from the archives
  queue.csv              one row per candidate: bucket, suggested finding, marker, provenance
  review.html            the review sheet: approve or reject each image, fix the label, export CSV

Usage: python3 scripts/xray-library/build_review_queue.py [--root nih_chest_xray] [--no-extract]
"""

import argparse
import csv
import json
import random
import tarfile
from collections import defaultdict
from pathlib import Path

SEED = 20261129
ATTRIBUTION = "NIH Clinical Center, ChestX-ray14 (Wang et al., CVPR 2017). https://nihcc.app.box.com/v/ChestXray-NIHCC"

# bucket: (NIH labels that qualify, view filter, how many candidates, MedLab finding, units, note for the reviewer)
# "only" means the image must carry exactly these labels (clean teaching examples).
BUCKETS = {
    "normal_pa":     ({"No Finding"}, "only", "PA", 90, "normal", "xray-u1; xray-u2; xray-u3; xray-u4", "Normal PA film."),
    "normal_ap":     ({"No Finding"}, "only", "AP", 30, "normal", "xray-u1; xray-u4", "Normal AP film. Note if the heart looks falsely enlarged."),
    "film_quality":  ({"No Finding"}, "only", "AP", 45, "normal", "xray-u1", "Pick films with rotation, poor inspiration or wrong penetration. Tick the quality problem."),
    "collapse":      ({"Atelectasis"}, "only", None, 54, "lobar_collapse", "xray-u3", "Lobar collapse. Name the lobe. Reject plate-like or subsegmental atelectasis."),
    "cardiomegaly":  ({"Cardiomegaly"}, "only", "PA", 45, "cardiomegaly", "xray-u4", "Cardiomegaly on a PA film."),
    "effusion":      ({"Effusion"}, "only", None, 45, "pleural_effusion", "xray-u5", "Pleural effusion. Grade small, moderate or large."),
    "pneumothorax":  ({"Pneumothorax"}, "only", None, 60, "pneumothorax", "xray-u5; xray-u8", "Pneumothorax. Mark tension if there is mediastinal shift."),
    "consolidation": ({"Consolidation", "Pneumonia"}, "any_only", None, 57, "consolidation", "xray-u7", "Consolidation or pneumonia. Name the lobe; note air bronchograms."),
    "interstitial":  ({"Fibrosis"}, "only", None, 36, "interstitial_reticular", "xray-u9", "Interstitial pattern: reticular, nodular or ground-glass."),
    "oedema":        ({"Edema"}, "includes", None, 45, "pulmonary_oedema", "xray-u10", "Pulmonary oedema. Note upper lobe diversion, Kerley B lines, bat-wing."),
    "nodule":        ({"Nodule"}, "only", None, 18, "nodule_benign", "xray-u11; xray-u2", "Solitary nodule. Mark benign-looking or suspicious."),
    "mass":          ({"Mass"}, "only", None, 18, "mass", "xray-u11", "Mass over 3 cm."),
    "tubes_lines":   (None, "icu", "AP", 75, "ett_correct", "xray-u12", "Look for ETT, central line, chest drain, NG tube or pacemaker. Set the device and whether it is correctly placed."),
}

FINDING_OPTIONS = [
    "normal", "lobar_collapse", "pleural_effusion", "pneumothorax", "tension_pneumothorax", "consolidation",
    "interstitial_reticular", "interstitial_nodular", "ground_glass", "pulmonary_oedema", "nodule_benign",
    "nodule_suspicious", "mass", "cardiomegaly", "widened_mediastinum", "tracheal_deviation", "aortic_abnormality",
    "hilar_lymphadenopathy", "goitre", "free_subdiaphragmatic_gas", "ett_correct", "ett_malpositioned",
    "cvc_correct", "cvc_malpositioned", "drain_correct", "drain_malpositioned", "ngt_correct", "ngt_malpositioned",
    "pacemaker",
]


def load(root: Path):
    rows = list(csv.DictReader(open(root / "Data_Entry_2017_v2020.csv")))
    boxes = defaultdict(list)
    with open(root / "BBox_List_2017.csv") as f:
        for r in csv.reader(f):
            if r[0] == "Image Index":
                continue
            x, y, w, h = map(float, r[2:6])
            boxes[r[0]].append({"label": r[1], "cx": (x + w / 2) / 1024, "cy": (y + h / 2) / 1024})
    return rows, boxes


def matches(row, labels, mode):
    found = set(row["Finding Labels"].split("|"))
    if mode == "only":
        return found == labels
    if mode == "any_only":
        return found <= labels and bool(found)
    if mode == "includes":
        return bool(found & labels) and len(found) <= 3
    return True


def age_band(age: int):
    for lo, hi, band in [(18, 30, "18-30"), (31, 50, "31-50"), (51, 65, "51-65"), (66, 80, "66-80")]:
        if lo <= age <= hi:
            return band
    return "80+"


def select(rows, boxes):
    rng = random.Random(SEED)
    adults = [r for r in rows if 18 <= int(r["Patient Age"]) <= 95]
    followups = defaultdict(int)
    for r in adults:
        followups[r["Patient ID"]] = max(followups[r["Patient ID"]], int(r["Follow-up #"]))

    used = set()
    queue = []
    for bucket, (labels, mode, view, count, finding, units, note) in BUCKETS.items():
        if mode == "icu":
            # No labels exist for tubes and lines. Patients with many portable AP films are usually in
            # intensive care, where lines and tubes are common.
            pool = [r for r in adults if r["View Position"] == "AP" and followups[r["Patient ID"]] >= 20]
        else:
            pool = [r for r in adults if matches(r, labels, mode) and (view is None or r["View Position"] == view)]
        # Images with a radiologist box first, then a random mix; one image per patient per bucket.
        rng.shuffle(pool)
        pool.sort(key=lambda r: 0 if r["Image Index"] in boxes else 1)
        patients = set()
        picked = []
        for r in pool:
            if r["Image Index"] in used or r["Patient ID"] in patients:
                continue
            picked.append(r)
            patients.add(r["Patient ID"])
            used.add(r["Image Index"])
            if len(picked) == count:
                break
        for r in picked:
            box = next((b for b in boxes.get(r["Image Index"], []) if not labels or b["label"] in labels), None)
            queue.append({
                "image_id": f"nih_{r['Image Index'][:-4]}",
                "file_name": r["Image Index"],
                "bucket": bucket,
                "suggested_finding": finding,
                "nih_labels": r["Finding Labels"],
                "view": r["View Position"],
                "sex": {"M": "male", "F": "female"}.get(r["Patient Sex"], "unknown"),
                "age_band": age_band(int(r["Patient Age"])),
                "marker_x": f"{box['cx']:.3f}" if box else "",
                "marker_y": f"{box['cy']:.3f}" if box else "",
                "marker_source": "nih_radiologist_box" if box else "",
                "unit_ids": units,
                "reviewer_note": note,
                "source": "NIH ChestX-ray14",
                "licence": "NIH: usage unrestricted, attribution required",
                "attribution": ATTRIBUTION,
                "label_source": "nlp",
            })
        print(f"{bucket:14} {len(picked):3} of {count} (pool {len(pool)})")
    return queue


def extract(root: Path, out: Path, names: set):
    out.mkdir(parents=True, exist_ok=True)
    wanted = {n for n in names if not (out / n).exists()}
    for archive in sorted((root / "archives").glob("images_*.tar.gz")):
        if not wanted:
            break
        with tarfile.open(archive) as tar:
            for member in tar:
                name = Path(member.name).name
                if name in wanted:
                    member.name = name
                    tar.extract(member, out)
                    wanted.discard(name)
    if wanted:
        print(f"WARNING: {len(wanted)} images not found in the archives")


REVIEW_HTML = """<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>MedLab X-ray review</title>
<style>
:root{--ink:#0E0F12;--muted:#6B6A65;--line:#E6E8EC;--blue:#0066FF;--red:#C2264B;--green:#1F8A4C}
*{box-sizing:border-box}body{margin:0;font:15px/1.5 system-ui,-apple-system,sans-serif;color:var(--ink);background:#fff}
header{position:sticky;top:0;z-index:5;background:#fff;border-bottom:1px solid var(--line);padding:12px 20px;display:flex;gap:16px;align-items:center;flex-wrap:wrap}
h1{font-size:18px;margin:0}select,button,input{font:inherit}button{border:0;border-radius:8px;padding:8px 14px;background:var(--blue);color:#fff;font-weight:600;cursor:pointer}
.count{color:var(--muted)}main{max-width:1180px;margin:0 auto;padding:20px}
.item{display:grid;grid-template-columns:minmax(0,560px) minmax(0,1fr);gap:24px;padding:24px 0;border-bottom:1px solid var(--line)}
@media(max-width:800px){.item{grid-template-columns:1fr}}
.img{position:relative;background:#000;border-radius:10px;overflow:hidden;cursor:crosshair}.img img{display:block;width:100%}
.dot{position:absolute;width:22px;height:22px;margin:-11px 0 0 -11px;border:3px solid #FFD400;border-radius:50%;pointer-events:none}
label{display:block;margin:10px 0 4px;font-weight:600;font-size:13px}.row{display:flex;gap:8px;flex-wrap:wrap}
.choice{border:1.5px solid var(--line);background:#fff;color:var(--ink)}.choice.on.ok{background:var(--green);border-color:var(--green);color:#fff}
.choice.on.no{background:var(--red);border-color:var(--red);color:#fff}.meta{color:var(--muted);font-size:13px}
textarea,select.f,input.t{width:100%;border:1.5px solid var(--line);border-radius:8px;padding:8px}textarea{min-height:60px}
.note{background:#F4F6FA;border-radius:8px;padding:10px 12px;margin-top:8px}
</style></head><body>
<header><h1>MedLab X-ray review</h1>
<input class="t" id="who" placeholder="Your name and role (e.g. Dr A. Smith, radiologist)" style="max-width:340px">
<select id="filter"></select><span class="count" id="count"></span>
<button id="export">Export CSV</button></header>
<main id="list"></main>
<script>
const QUEUE = __QUEUE__;
const FINDINGS = __FINDINGS__;
const KEY = "medlab-xray-review-v1";
let state = {}; try { state = JSON.parse(localStorage.getItem(KEY) || "{}") } catch (e) {}
const save = () => { try { localStorage.setItem(KEY, JSON.stringify(state)) } catch (e) {} ; count() };
const who = document.getElementById("who"); who.value = state.__who || ""; who.oninput = () => { state.__who = who.value; save() };
const buckets = [...new Set(QUEUE.map(q => q.bucket))];
const filter = document.getElementById("filter");
filter.innerHTML = '<option value="">All findings</option>' + buckets.map(b => `<option>${b}</option>`).join("");
filter.onchange = render;
function count() {
  const done = QUEUE.filter(q => state[q.image_id] && state[q.image_id].decision).length;
  const ok = QUEUE.filter(q => state[q.image_id] && state[q.image_id].decision === "approve").length;
  document.getElementById("count").textContent = `${done} of ${QUEUE.length} reviewed, ${ok} approved`;
}
function get(q) { return state[q.image_id] || (state[q.image_id] = { finding: q.suggested_finding, x: q.marker_x, y: q.marker_y, severity: "", location: "", quality: "", vignette: "", notes: "", decision: "" }) }
function render() {
  const list = document.getElementById("list"); list.innerHTML = "";
  QUEUE.filter(q => !filter.value || q.bucket === filter.value).forEach(q => {
    const s = get(q); const el = document.createElement("section"); el.className = "item";
    el.innerHTML = `
      <div><div class="img"><img loading="lazy" src="images/${q.file_name}" alt=""><div class="dot" ${s.x ? "" : "hidden"}></div></div>
        <p class="meta">Click the image to place the marker on the main finding.</p></div>
      <div><p class="meta">${q.image_id} &middot; ${q.view} &middot; ${q.sex}, ${q.age_band} &middot; NIH label: ${q.nih_labels}</p>
        <div class="note">${q.reviewer_note}</div>
        <label>Decision</label><div class="row"><button class="choice ok" data-d="approve">Approve</button><button class="choice no" data-d="reject">Reject</button></div>
        <label>Main finding</label><select class="f" data-k="finding">${FINDINGS.map(f => `<option ${f === s.finding ? "selected" : ""}>${f}</option>`).join("")}</select>
        <label>Side and location (e.g. right lower zone)</label><input class="t" data-k="location" value="${s.location}">
        <label>Severity</label><select class="f" data-k="severity">${["", "mild", "moderate", "severe"].map(v => `<option ${v === s.severity ? "selected" : ""}>${v}</option>`).join("")}</select>
        <label>Film quality problems (rotated, poor inspiration, under/over-penetrated)</label><input class="t" data-k="quality" value="${s.quality}">
        <label>Other findings and notes</label><textarea data-k="notes">${s.notes}</textarea>
      </div>`;
    const dot = el.querySelector(".dot");
    const place = () => { if (s.x) { dot.hidden = false; dot.style.left = (s.x * 100) + "%"; dot.style.top = (s.y * 100) + "%" } };
    place();
    el.querySelector(".img").onclick = e => { const r = e.currentTarget.getBoundingClientRect(); s.x = ((e.clientX - r.left) / r.width).toFixed(3); s.y = ((e.clientY - r.top) / r.height).toFixed(3); place(); save() };
    el.querySelectorAll("[data-d]").forEach(b => { b.classList.toggle("on", s.decision === b.dataset.d); b.onclick = () => { s.decision = b.dataset.d; el.querySelectorAll("[data-d]").forEach(o => o.classList.toggle("on", o === b)); save() } });
    el.querySelectorAll("[data-k]").forEach(i => i.oninput = () => { s[i.dataset.k] = i.value; save() });
    list.appendChild(el);
  });
  count();
}
document.getElementById("export").onclick = () => {
  const cols = ["image_id","file_name","bucket","decision","finding","location","severity","quality","marker_x","marker_y","notes","view","sex","age_band","unit_ids","nih_labels","source","licence","attribution","confirmed_by"];
  const esc = v => `"${String(v ?? "").replace(/"/g, '""')}"`;
  const lines = [cols.join(",")].concat(QUEUE.map(q => { const s = get(q); const row = { ...q, ...s, marker_x: s.x, marker_y: s.y, confirmed_by: s.decision ? (state.__who || "") : "" }; return cols.map(c => esc(row[c])).join(",") }));
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([lines.join("\\n")], { type: "text/csv" })); a.download = "xray-review.csv"; a.click();
};
render();
</script></body></html>
"""


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", default="nih_chest_xray")
    parser.add_argument("--no-extract", action="store_true")
    args = parser.parse_args()
    root = Path(args.root)
    out = root / "review"

    rows, boxes = load(root)
    queue = select(rows, boxes)
    out.mkdir(parents=True, exist_ok=True)
    with open(out / "queue.csv", "w", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=list(queue[0].keys()))
        writer.writeheader()
        writer.writerows(queue)
    html = REVIEW_HTML.replace("__QUEUE__", json.dumps(queue)).replace("__FINDINGS__", json.dumps(FINDING_OPTIONS))
    (out / "review.html").write_text(html)
    print(f"{len(queue)} candidates -> {out / 'queue.csv'}")
    if not args.no_extract:
        extract(root, out / "images", {q["file_name"] for q in queue})
        print(f"images -> {out / 'images'}")


if __name__ == "__main__":
    main()
