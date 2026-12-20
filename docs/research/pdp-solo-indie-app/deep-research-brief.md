---
question: Does Indonesia's data protection law (UU PDP and PP 33/2026) apply to a free public web app run by one person, and which choices make it heavy?
depth: standard-research
output: chat+files
source-boundary: public-standard
languages: search Indonesian and English; report English
domain: small-business-id, secondary legal (sensitive: legal)
date: 2026-12-21
note: Not legal advice. Written for the owner of runify; a lawyer should read the open points.
---

# Data protection law for a solo, free, public web app

## answer

Yes, it applies. The law counts an individual as a controller [S1], and the only way out is "personal or household activity" [S1]. The Constitutional Court reads that as the private sphere [S2]. The new regulation adds that the processing must not let other people outside the person's own control reach the data [S4][S5]. A public app where strangers sign up and the operator holds their data does not fit that. Being free does not help much: "non-commercial" is one listed condition, but no source treats it as enough [S2][S3].

There is no size exemption. The regulation has no small-business carve-out; size only lowers the fine, which may be set as low as Rp0, and changes how a data protection officer is chosen [S4]. It takes effect on 16 January 2027 [S4][S6][S7].

Two choices make it heavier:
1. **Photos with faces.** The regulation's own explanation names "gambar wajah" (face image) as an example of biometric data, which is special ("spesifik") data [S4][S9]. Processing special data requires a written impact assessment (DPIA) before processing [S4]. Whether a stored photo that nobody analyses counts is not settled; the EU says it does not [S11], Indonesian commentators say it does [S10].
2. **Children.** Anyone under 18 is a child [S4], and children's data is special data that needs parent or guardian consent [S1][S4].

Registration as a private electronic system operator (PSE Lingkup Privat) also covers individuals ("orang") and has no exemption for free or hobby apps [S12]. Whether a private-only app falls under one of its triggers is open.

## reasoning

1. Scope. UU 27/2022 defines "Setiap Orang" as "orang perseorangan atau korporasi" [S1]. It does not apply to processing "oleh orang perseorangan dalam kegiatan pribadi atau rumah tangga" [S1].
2. The Court: the exemption is the "ranah privat" of the individual, and it is lost when "disalahgunakan untuk kegiatan profit oriented" [S2][S3]. The case was about e-commerce; free public apps were not decided.
3. PP 33/2026 Pasal 3(2) lists what personal activity covers: own needs, "bukan merupakan kegiatan profesional dan/atau komersial; dan/atau" "tidak diperuntukkan bagi publik" [S4][S5]. Its explanation of the last item: processing that does not let data "dapat diakses oleh pihak lain di luar kendali Subjek Data Pribadi perorangan" [S4]. runify's operator and host can reach users' data, so this item fails. The literal "dan/atau" lets someone argue that non-commercial alone is enough; no source supports that reading (inference).
4. No size rule: the PP's fine factors include "skala usaha", the fine "dapat ditetapkan sampai dengan Rp0,00", and sanctions may come "dengan atau tanpa didahului" a written warning [S4].
5. Duties for every controller include: correcting data within "3 x 24" hours of a request [S1]; requests for access, copies and consent withdrawal within 3 x 24 hours [S6]; a breach notice within 3 x 24 hours [S6]; fines up to 2% of annual income [S6].
6. Special data: health, biometric, genetic, criminal, children's and personal financial data [S8][S4]. A DPIA is required for "pemrosesan atas Data Pribadi yang bersifat spesifik", with no size threshold [S4].
7. PSE: "PSE Lingkup Privat ... oleh orang, badan usaha, dan masyarakat"; "Setiap PSE Lingkup Privat wajib melakukan pendaftaran"; triggers include social networking and services offering text or images [S12]. Access blocking is the sanction, per a law firm [S15].
8. Enforcement today: Komdigi still carries the supervisory role until the PDP agency is formed [S13]. No case against an individual or a small free app was found (absence of evidence, not proof).

## confidence

**Headline: 68** (legal weights SQ .30, EC .20, CG .20, CO .15, VR .15; sensitive-domain floor 60 applied to display only).

| Code | Axis | What it measures |
| ---- | ---- | ---------------- |
| SQ | Source Quality | Authority and tier of sources (T0–T3) |
| EC | Evidence Convergence | Independent sources agreeing |
| CG | Claim Grounding | How well excerpts support the claim |
| CO | Coverage | Scope, geography, time, alternatives explored |
| VR | Verification Rigor | Fetch success, ledger quality, recency |

Scores are structured estimates, not statistical certainty.

| Claim | SQ | EC | CG | CO | VR | Headline | Weakest |
| --- | --- | --- | --- | --- | --- | --- | --- |
| C1 The law applies; the personal exemption does not cover a public app | 70 | 75 | 85 | 70 | 80 | **76** | SQ: law text read from mirrors |
| C2 PP 33/2026 starts 16 Jan 2027 and has no size exemption | 65 | 70 | 90 | 75 | 80 | **75** | SQ: PP read from a mirror with official gazette details |
| C3 Face photos make it special data and need a DPIA | 65 | 55 | 70 | 50 | 75 | 63 → **55** (contested cap; floor 60 shown) | CO: untested in Indonesia |
| C4 Baseline duties: notice, basis, 3x24 h rights and breach notice | 65 | 70 | 80 | 70 | 70 | **71** | SQ: some timings from a law firm |
| C5 PSE registration covers individuals; no hobby exemption | 75 | 50 | 70 | 50 | 70 | **65** | EC: one primary text, no official FAQ |
| C6 No enforcement against individuals or small apps found | 60 | 50 | 75 | 45 | 70 | **60** | CO: absence of evidence |

## conflicts

- Face photos: Indonesian text and commentary lean "biometric" [S4][S10]; the EU limits it to "specific technical means" [S11]. Unresolved for Indonesia.
- "dan/atau" in PP Pasal 3(2): a literal reading could make non-commercial enough; the Court's "ranah privat" reading and the explanation of item (c) point the other way [S2][S4].

## unverified

- Official copy of PP 33/2026 on peraturan.go.id or JDIH Setneg (only a mirror with gazette details was read).
- Komdigi's PSE criteria or FAQ for individual developers (pages blocked).
- A 2 July 2026 report that Komdigi listed Strava among unregistered PSEs (page blocked).
- Whether runner race results or fitness data count as health data.
- MK decision 151/PUU-XXII/2024 changing the DPO test.

## references

[S1] Republik Indonesia, "UU No. 27 Tahun 2022 tentang Pelindungan Data Pribadi," Wikisource transcription, 2022, https://id.wikisource.org/wiki/Undang-Undang_Republik_Indonesia_Nomor_27_Tahun_2022 (accessed 2026-12-21).
[S2] Mahkamah Konstitusi, "Putusan 108/PUU-XX/2022," pasal.id, 2023, https://pasal.id/en/peraturan/putusan-mk/puu-mk-108-2022 (accessed 2026-12-21).
[S3] Hukumonline, "MK: UU PDP Lindungi Pemrosesan Data Privat Bersifat Nonkomersil," 2023, https://www.hukumonline.com/berita/a/mk--uu-pdp-lindungi-pemrosesan-data-privat-bersifat-nonkomersil-lt6454b8bc84511 (accessed 2026-12-21).
[S4] Republik Indonesia, "PP No. 33 Tahun 2026 tentang Peraturan Pelaksanaan UU 27/2022" (LN 2026/88), mirror at Meridian Hukum, https://meridianhukum.com/peraturan/pp-no-33-tahun-2026 (accessed 2026-12-21).
[S5] Justisio, "PP 33/2026," https://justisio.com/regulation/indonesia/dbwgcly3epltypka7sebq61yx (accessed 2026-12-21).
[S6] SIP Law Firm, "PP 33/2026 Pelindungan Data Pribadi," 2026, https://siplawfirm.id/resources/pp-33-2026-pelindungan-data-pribadi (accessed 2026-12-21).
[S7] Katadata, "PP Pelindungan Data Pribadi Berlaku Januari 2027," 3 Sep 2026, https://katadata.co.id/finansial/makro/6a9979b7c5745/pp-pelindungan-data-pribadi-berlaku-januari-2027-ini-aturan-baru-data-anak (accessed 2026-12-21).
[S8] pasal.id, "UU 27/2022 Pasal 4," https://pasal.id/peraturan/uu/uu-no-27-tahun-2022/pasal-4 (accessed 2026-12-21).
[S9] Hukumonline Klinik, "Scan Retina Mata, Apakah Melanggar Pelindungan Data Pribadi?," https://www.hukumonline.com/klinik/a/scan-retina-mata-apakah-melanggar-pelindungan-data-pribadi-lt681b3d6439d61/ (accessed 2026-12-21).
[S10] Katadata, "Potensi Sanksi jika Ambil Foto Pelari tanpa Izin," 3 Nov 2025, https://katadata.co.id/amp/digital/teknologi/69087f20a4786/potensi-sanksi-jika-ambil-foto-pelari-tanpa-izin-dan-diunggah-di-aplikasi-ai (accessed 2026-12-21).
[S11] GDPR-Info, "Recital 51," https://gdpr-info.eu/recitals/no-51/ (accessed 2026-12-21).
[S12] Kemkominfo, "Permenkominfo No. 5 Tahun 2020," BPK JDIH, https://peraturan.bpk.go.id/Download/197017/Nomor%205%20Tahun%202020.pdf (accessed 2026-12-21).
[S13] Katadata, "Komdigi: Perpres Lembaga Pengawas PDP Masuk Tahap Final," 5 Nov 2026, https://katadata.co.id/digital/teknologi/6aec368e80c97/komdigi-perpres-lembaga-pengawas-pdp-masuk-tahap-final (accessed 2026-12-21).
[S15] BP Lawyers, "Pemblokiran PSE Komdigi," 19 Oct 2026, https://bplawyers.co.id/2026/10/19/pemblokiran-pse-komdigi/ (accessed 2026-12-21).

## recommendation

Judgment, not law:
- Do not drop photos: they are the heart of memories and the race book. Write the one-time DPIA instead (a short document: what, why, risks, safeguards) and never analyse faces.
- Set an 18+ rule at sign-up. That removes the children's-data duties.
- Before opening to the public: privacy policy, a contact address that is read, account export and delete, a written breach procedure, and a short record of processing.
- Ask a lawyer two things: PSE registration for an individual's free app, and whether stored face photos count as biometric.
