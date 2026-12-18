# Reading an order of battle

The review covers [240 American Revolution studies](../campaigns/american-revolution/research/OOB.md), [the Bastille](../campaigns/french-revolution/research/OOB.md) and [725 French Revolutionary Wars studies](../campaigns/french-revolutionary-wars/research/OOB.md). Start with a study’s comparison, then check the particular claim you need. A battle can have a well-documented commander, a disputed total and a largely conjectural arrangement of units.

In the atlas, expand **Order of battle evidence** to see the comparison and the two sides. Select a formation and open **Formation evidence** to see its people, commanders, mapped entries and roster. Numbers in brackets identify sources in the study. Each link has a note about the passage, table or date used. The same numbers travel with **Export order of battle** and the command-line export.

## What the ratings cover

**Identity** asks whether the named force or group can be identified. **Participation** asks whether the record places it in the event or role shown. A source can identify a regiment without placing its whole strength on the field. Commander, headcount, vessel count and individual roster entries have their own ratings. The counts below include repeated appearances across studies.

| Rating | Claims | Interpretation |
| --- | ---: | --- |
| Corroborated | 7,127 | Multiple accounts agree. At least two supporting works remain after setting aside Wikipedia and Nafziger. Some accounts may share earlier evidence. |
| Documented | 41,630 | At least one source beyond Wikipedia supports the claim. It may be the only account, or other accounts may depend on it. |
| Limited | 1,938 | The source covers only part of the claim, a different date, a wider force or a detail still dependent on Wikipedia. |
| Disputed | 869 | The evidence conflicts. Read the note before using the displayed name, role or number. |
| Illustrative | 527 | A map grouping or representation is a reconstruction. |
| Unverified | 0 | Reserved for a claim with no adequate citation. |

Of the **52,091 assessments**, 29,272 concern identity or participation, 10,482 concern command, 1,283 concern people or vessels and 11,054 concern named subdivisions or roster entries. Wikipedia is the sole source for 925 limited claims and 6 illustrative entries. Review coverage measures the work checked. It does not certify every participant, exact position or strength.

## The Nafziger comparison

| Coverage | Studies | How to use it |
| --- | ---: | --- |
| Same action | 191 | A return concerns this engagement or an episode within the study. Check which side, date and echelon it covers. |
| Related forces only | 632 | The comparison uses a related army, station, campaign, expedition or adjacent date. It cannot establish attendance by itself. |
| No matching return located | 143 | No usable match was found in the material screened. The study cites other evidence. New records may change this assessment. |

The search used the [U.S. Army Combined Arms Research Library collection](https://auls.primo.exlibrisgroup.com/discovery/collectionDiscovery?vid=01AULS_INST%3ACARL&inst=01AULS_INST&collectionId=81240848620009191) and its [2012 finding aid](https://archive.org/details/NafzigerOrdersOfBattleCollectionFindingAid). The [Napoleon Series directory](https://www.napoleon-series.org/nafzigger/) presented a verification challenge. The comparisons use archived copies of the Army’s own PDFs. The catalog offers a second way to find a work if an archive link stops working.

The [American inventory](../campaigns/american-revolution/research/nafziger.json) screens 223 records from 1775–83, including naval and overseas operations. The [French Revolutionary Wars inventory](../campaigns/french-revolutionary-wars/research/nafziger.json) screens 727 catalog records in the period 1792–1802. The 1789 search yielded no applicable Bastille return. Of 950 records, 916 archived PDFs were available, totaling 1,705 pages. The studies cite 224 distinct PDFs. The other files help distinguish overlapping titles, related forces and irrelevant returns. The repository stores links and checksums, without copies of the documents.

Four American Revolution records and [30 French Revolutionary Wars records](../campaigns/french-revolutionary-wars/README.md#archive-gaps) lacked a usable copy in this search. The table lists the four American records. All unavailable files are marked with `"pdf": null`. A catalog title supplies no evidence for a unit, commander or count.

| Code | Catalog title |
| --- | --- |
| 777XBQ | British regiments raised in 1777 |
| 781CAK | Battle of Guilford Court House, 15 March 1781 |
| 782NBAB | Battle of Pondicherry, 17 February 1782 |
| 783NAAA | French ships of the line, January 1783 |

## Reading the comparisons

* At [Concord](../campaigns/american-revolution/research/oob/1775.md#concord), 775DAE lists Smith’s expedition. The park places about 96 regulars at the bridge. Four companies at the farm and the later relief party have separate entries. Adding them to the earlier bridge count would misstate the comparison.
* At [Princeton](../campaigns/american-revolution/research/oob/1777.md#princeton), 777AAH repeats the figures of 2,400 infantry and 20 cavalry in the earlier Trenton list, 776LAG. Washington’s report and Howe’s account help distinguish the units present on January 3.
* At [Guilford Court House](../campaigns/american-revolution/research/oob/1781.md#guilford-court-house), a March 1 return provides context. The catalog entry for the March 15 battle was located, but its text could not be checked.
* At [Valmy](../campaigns/french-revolutionary-wars/research/oob/1792.md#valmy), the Prussian first phase and later deployment list different formations. The deployment credits Chuquet. Citations to both works can trace the same evidence. At the [Bastille](../campaigns/french-revolution/research/oob/1789.md#bastille), two accounts give 82 veterans and 32 Swiss. Those groups exclude the governor and other staff.

The review also used official returns, dispatches, rolls, letters, ship logs, regimental histories, historical scholarship, park and museum accounts. Dates, ranks, variant spellings, changes of command and the populations counted matter. A list of prisoners may include civilians. A ship’s commission can predate its assignment. A service roll can span several days. Consult the scan when a name or number depends on optical character recognition.

## Maintaining the review

The [study format](study-format.md#source-assessments) defines the records. Revise the study JSON first. Recheck the numbered sources whenever a bibliography changes. Preserve differences in the scope notes and summaries. Review a new source in its original context before changing a rating. Do not infer agreement from the number of links.

Run `npm run audit:oob` offline to check all published assessments and compare the year reports to the source files. Each study’s report contains a SHA-256 digest of its order of battle and ordered bibliography. Changes to citations, roles, dates and counts therefore require review even if the source numbers still resolve. The audit cannot tell whether a passage supports the historical interpretation.

To compare local copies against the inventory, name each file by its uppercase code with a lowercase `.pdf` suffix, then run `npm run audit:oob -- --pdf-dir /path/to/copies`. This check reads the files locally and makes no network requests.

After checking any differences, run `npm run audit:oob -- --write` to regenerate the campaign and year reports. For American Revolution edits, also run `npm run audit:revolution -- --write` to refresh the broader review queue and source index. These commands do not assign ratings. The web build excludes the research reports and inventories.
