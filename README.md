# Sold For

[Sold For on CoolCode](https://coolcode.ca/soldfor/) · [Sources and method](https://coolcode.ca/soldfor/#method)

Guess which federal auction lot sold for more. Search by item or town to compare minimum bids with sold prices and challenge a friend.

<!-- coolcode:guide -->
Pick the Bedford piano or the Pictou canoe. After the reveal, choose Search “Canoe” to compare six 2025 records. Open a row to see the bid gap and original CSV. Deal a pair turns your results into a challenge you can share without the answer.
<!-- /coolcode:guide -->

## Try a challenge

- [One canoe or a lot of 17?](https://coolcode.ca/soldfor/#view=challenge&a=2025-R5HA0018808&b=2025-R5MO0020074) Pick either lot to reveal the two published prices, their difference and links to the original ZIP. Copy challenge link gives a friend the same two choices in the same order.
- [Search the six 2025 canoe records](https://coolcode.ca/soldfor/#view=sales&year=2025&q=Canoe&place=&sort=recent&page=1) or type another item or town. Press Enter to jump to the matches. Compare the Pictou lot with the lot of 17 in Courcelette. One match is actually a lot of paddles, so check the title.
- Each bar runs from zero to the sold price. The vertical line marks a nonnegative minimum bid. The largest sold price or minimum on the visible page sets its scale. Open an eligible row to zoom in on that record alone. Subtracting the smaller amount from the larger one preserves the precision in the files. The game uses the higher of the two sold prices as its scale.
- Deal a pair draws from all matching pages. It chooses one eligible lot at random, then one with a different sold price. It skips titles containing “contract”, withheld titles, conflicting IDs, negative minimums and nonpositive prices. A title check cannot identify every contract. Check the source, especially for extreme amounts. Challenges leave your six-round score intact.

## What the records mean

Public Services and Procurement Canada publishes GCSurplus sales in dated ZIP files. This edition spans August 2015 to December 2025 with gaps and overlapping releases. Match ID, closing date, location, normalized display text and both price fields before combining repeated rows. Preserve every reference and flag conflicting versions. ID alone is unsafe. Do not sum the files or imply continuous coverage. There is no separate April–June 2020 release. Prices apply to a lot, which can include multiple items or a service contract. Some amounts have sub-cent precision. A negative minimum is flagged. Omit all contact, address and comment fields, and mask possible contact strings in titles and towns. Game art is illustrative. The actual amounts come from the CSVs.

The footer shows the date the inputs were checked. This is a reviewed snapshot. The date does not imply continuous monitoring. The publisher links, file names and SHA-256 checksums are in [sources.json](sources.json).

## Privacy and navigation

Search and selection run locally. The tool uses no cookies or browser storage. Copy search link includes your search text, filters and page in the URL fragment. Copy challenge link includes only the public sale IDs and closing years for the pair, with no search text, guesses or score. Check the URL before sharing it. The shared CoolCode counter identifies the tool. Following a source link opens the publisher’s site. Fonts are self-hosted with their licences in web/. Use relative paths for assets and keep the final navigation pass in scripts/build.py after generating all pages.

## Expand or customize

1. Edit [web/presets.json](web/presets.json). Set searches and a positive pageSize. Add pairs of [sale ID, drawing name] entries to rounds, supplying each corresponding local web/art/NAME.svg. Use eligible IDs with one version and distinct sold amounts. Under related, map each drawing name to an optional archive search term that matches that record, such as fleet to Canoe. Re-run the collector to embed the new game lots. Search accepts any text, year and published location code. The first pair opens by default. Visitors can use the complete index.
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
