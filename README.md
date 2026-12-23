# Sold For

[Sold For on CoolCode](https://coolcode.ca/soldfor/) · [Sources and method](https://coolcode.ca/soldfor/#method)

Guess which surplus lot sold for more. Search federal auction records by item and town to compare minimum bids with final prices.

<!-- coolcode:guide -->
Start with the Bedford piano and the Pictou canoe. Each answer reveals both sold prices, the minimum bids and the exact CSV records. In Search all sales, choose 2025 and look up canoe. Compare a single canoe with the lot of 17.
<!-- /coolcode:guide -->

## What the records mean

Public Services and Procurement Canada publishes GCSurplus sales in dated ZIP files. This edition spans August 2015 to December 2025 with gaps and overlapping releases. Match ID, closing date, location, normalized display text and both price fields before combining repeated rows. Preserve every reference and flag conflicting versions. ID alone is unsafe. Do not sum the files or imply continuous coverage. There is no separate April–June 2020 release. Prices apply to a lot, which can include multiple items or a service contract. Some amounts have sub-cent precision. A negative minimum is flagged. Omit all contact, address and comment fields, and mask possible contact strings in titles and towns. Game art is illustrative. The actual amounts come from the CSVs.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. The link you copy includes the selected record or comparison, so check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

1. Edit [web/presets.json](web/presets.json). Set searches and a positive pageSize. Add pairs of [sale ID, drawing name] entries to rounds, supplying each corresponding local web/art/NAME.svg. Use IDs with one version and distinct sold amounts. Re-run the collector to embed the new game lots. Search accepts any text, year and published location code. The first pair opens by default. Visitors can use the complete index.
2. Search shortcuts need no network refresh. For a source change, download the official files, check their layout and coverage, calculate each digest with `sha256sum` and edit the URL, file name and digest in sources.json. Advance edition to the actual review date. Use Python’s standard library. Record each ZIP’s count and date range. Retain earlier releases for cross-file comparison. Recheck the fields and validation in scripts/collect.py for a new edition.
3. Run `python3 scripts/collect.py --output /tmp/soldfor-review/records.json`. Add `--cache /path/to/files` to read the named files offline. Review changes in counts, any missing values, the worked examples and exact source references before copying both records.json and the sales/ directory into web/. Keep earlier releases available in Git. Update dates and examples in web/index.html, tool.json, this guide and the tests as needed.
4. Run the checks below. Preview with `python3 -m http.server 8000 --directory dist`. Check the selected examples and the sources on desktop and mobile. Commit only reviewed inputs, source, tests and documentation. Verify both Git email fields and run `git push origin main`. The Pages workflow builds offline and publishes after tests pass.
5. Verify the live page, then follow the [CoolCode release checklist](https://github.com/jsdyer/jsdyer.github.io/blob/main/docs/tool-lifecycle.md) including guide, metadata and operations checks.

## Checks

The build requires Python 3. Browser checks use Playwright and Chromium.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -v
python3 scripts/build.py
python3 -m pip install -r tests/browser-requirements.txt
python3 -m playwright install chromium
python3 tests/browser_smoke.py
```
