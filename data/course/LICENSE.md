# Reading course data

- `tanzil-uthmani-2017.txt` — lines of the Tanzil.net Uthmani Quran text (the
  copy linked from cpfair/quran-tajweed, downloaded ca. 2017-04-06), copied
  byte for byte for the ayahs the course uses. Tanzil Project, https://tanzil.net
  — used under the Tanzil terms of use (verbatim, with attribution).
- `tajweed-source.json` — quran-tajweed by Collin Fair,
  https://github.com/cpfair/quran-tajweed, CC BY 4.0. Subset: course ayahs only.
- `ayahs.json` — built by `scripts/course/build.ts` from the two files above and
  the quran-align word timings (`data/timing/alafasy`, CC BY 4.0).
