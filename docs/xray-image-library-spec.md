# X-ray image library: specification

What MedLab needs to ship chest X-ray. Once the library arrives, I'll handle the code side: importing, uploading the images, and switching the cases to real images.

## 1. The images

| Requirement | Detail |
|---|---|
| Type | Real chest radiographs of adults (18 and over). No children, no synthetic or AI-generated images. |
| Views | PA (posteroanterior) and AP (anteroposterior). Supine and portable AP films are welcome, and the metadata must mark them. Lateral films are optional. |
| Format | DICOM, or PNG in grayscale. If PNG, use 16-bit, or 8-bit at full dynamic range (not clipped). No JPEG. |
| Resolution | At least 2048 px on the long edge. 1024 px is the absolute floor. |
| Framing | The whole chest visible, from the lung apices to both costophrenic angles. Not cropped, not rotated by editing. |
| Annotations | None burned into the image: no arrows, circles or text. MedLab draws its own markers. |
| De-identification | No name, ID, date of birth, accession number, hospital name or exam date, either burned into the image or in DICOM tags. "L"/"R" side markers are fine. |
| Licence | Must allow **commercial** educational use and showing the images to paying users. CC0, CC BY, or written permission from the owner are fine. **Not acceptable:** "NonCommercial" (NC) licences, research-only data use agreements, and anything that bans redistribution. This rules out Radiopaedia and MIMIC-CXR. |
| Diagnosis confirmed | Each image's main finding must be confirmed by a radiology report or a clinician's review. Labels made by software alone (as in NIH ChestX-ray14) must be checked by a clinician before use. |

## 2. What we need, by unit

The **Target** column is the full library. Half of it (the **Launch** column) is enough to ship.

| Unit | Findings needed | Target | Launch |
|---|---|---|---|
| All units | **Normal PA**, mix of sexes and ages | 60 | 30 |
| All units | **Normal AP or portable** | 20 | 10 |
| 1. Projection & quality | Rotated (10), poor inspiration (10), under- or over-penetrated (10) | 30 | 15 |
| 2. ABCDE approach | Reuses the images below, plus easily missed findings: behind the heart, apical, below the diaphragm (free gas under the diaphragm) | 15 | 8 |
| 3. Lung field anatomy | Lobar collapse and silhouette signs: right middle lobe (loss of the right heart border), lingula, left lower lobe (behind the heart), right upper lobe, left upper lobe. 6–8 of each. | 35 | 18 |
| 4. Cardiac silhouette | Cardiomegaly on PA films (20). Normal heart that looks enlarged on AP (10). | 30 | 15 |
| 5. Pleural space | Effusion small, moderate and large (10 each, some on both sides). Simple pneumothorax, small and large (10 each). | 50 | 25 |
| 6. Mediastinal contours | Widened mediastinum (10), tracheal deviation (8), unfolded or dilated aorta (6), enlarged hilar lymph nodes (8), retrosternal goitre (4) | 36 | 18 |
| 7. Community-acquired pneumonia | Consolidation in each lobe: right upper, right middle, right lower, left upper, left lower (6 each), some with air bronchograms. Patchy or bilateral pneumonia (8). | 38 | 19 |
| 8. Pneumothorax: simple vs tension | Tension pneumothorax with mediastinal shift (10). After drain insertion (5). | 15 | 8 |
| 9. Interstitial patterns | Reticular or fibrotic (10), nodular or miliary (8), ground-glass (6) | 24 | 12 |
| 10. Pulmonary oedema | Upper lobe diversion (6), Kerley B lines (8), bat-wing oedema (10). Non-cardiogenic oedema, e.g. ARDS (6). | 30 | 15 |
| 11. Solitary pulmonary nodule | Benign-looking, e.g. calcified granuloma (10). Suspicious: spiculated nodule or a mass over 3 cm (10). | 20 | 10 |
| 12. Post-procedure films | Breathing tube (ETT) correctly placed (6) and too low or in the right main bronchus (6). Central line correct (6) and misplaced (6). Chest drain correct (6) and misplaced (4). Feeding tube (NG) correct (4) and in the airway (4). Pacemaker (4). | 46 | 23 |
| **Total** | | **≈ 450** | **≈ 225** |

One image can count for more than one unit. For example, an effusion that also shows cardiomegaly counts for units 4 and 5. List every finding in the metadata.

## 3. Metadata (one CSV for the whole library)

One row per image.

| Column | Example | Notes |
|---|---|---|
| `image_id` | `cxr_0001` | Unique |
| `file_name` | `cxr_0001.png` | |
| `view` | `PA` | `PA`, `AP`, `AP_supine` or `lateral` |
| `primary_finding` | `pleural_effusion` | From the list below |
| `secondary_findings` | `cardiomegaly; pulmonary_oedema` | Separated by semicolons |
| `side` | `right` | `left`, `right`, `bilateral` or `none` |
| `location` | `right lower zone` | Lobe or zone |
| `severity` | `moderate` | `mild`, `moderate` or `severe` |
| `marker_x`, `marker_y` | `0.68`, `0.79` | Centre of the main finding, as a share of image width and height (0–1, top-left is 0,0). |
| `quality_flags` | `rotated; poor_inspiration` | Leave empty if the film is adequate |
| `sex` | `female` | `female`, `male` or `unknown` |
| `age_band` | `51-65` | `18-30`, `31-50`, `51-65`, `66-80`, `80+` |
| `unit_ids` | `xray-u5; xray-u4` | Which units it suits |
| `source` | `NIH ChestX-ray14` | Dataset or institution |
| `licence` | `CC0` | Plus the attribution text, if the licence requires it |
| `confirmed_by` | `Dr A. Example, radiologist` | Name and role |
| `confirmation_basis` | `radiology report` | `radiology report` or `clinician review` |
| `vignette` | `72M, 3 days of breathlessness, SpO₂ 91%` | Optional, but it makes the case much better |

**List of findings (`primary_finding`):**

| Group | Values |
|---|---|
| Normal | `normal` |
| Collapse | `lobar_collapse` |
| Pleura | `pleural_effusion`, `pneumothorax`, `tension_pneumothorax` |
| Lungs | `consolidation`, `interstitial_reticular`, `interstitial_nodular`, `ground_glass`, `pulmonary_oedema`, `nodule_benign`, `nodule_suspicious`, `mass` |
| Heart and mediastinum | `cardiomegaly`, `widened_mediastinum`, `tracheal_deviation`, `aortic_abnormality`, `hilar_lymphadenopathy`, `goitre` |
| Abdomen | `free_subdiaphragmatic_gas` |
| Tubes and lines | `ett_correct`, `ett_malpositioned`, `cvc_correct`, `cvc_malpositioned`, `drain_correct`, `drain_malpositioned`, `ngt_correct`, `ngt_malpositioned`, `pacemaker` |

Need a value that isn't here? Add it and tell me.

## 4. Delivery

- One folder holding all the images (flat, no subfolders) plus `manifest.csv`, shared by drive link. Don't email it.
- A `LICENCES.md` naming each source, its licence, a link to the licence, and the required attribution.
- Send it in batches if that's easier. The 60 normal PA films plus units 5 and 7 are enough for a first release.

## 5. What I do once it arrives

1. Check every file against this spec and report any problems.
2. Convert the CSV into the app's manifest and upload the images to storage.
3. Switch the case generator from painted-on findings to picking a real image for the condition.
4. Re-enable the X-ray pages and units, add attribution where the licence requires it, and remove the old datasets from git.
5. Send you the cases to review before they go live.
