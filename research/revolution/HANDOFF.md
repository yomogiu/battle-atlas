# American Revolution checkpoint

The user wants the rest of the American Revolutionary War in Battle Atlas, including the war at sea, as military history education. Teach key commanders, formations and field movements. Make each order of battle as detailed as the evidence permits. Cross-check Wikipedia against military history, university sources or public articles. Flag uncertain details for review while still building the scenario.

## State at transfer

The 20 new JSON studies run from Lexington to Princeton, with a separate retreat study around the pre-existing Concord scenario. They are drafts. Independent narratives were compared with Wikipedia, but individual entries, assignments and claims still need checking, especially where the secondary narrative is brief. The evidence for every child formation has not been independently confirmed. Read each review field and its sources. Geographic artwork is illustrative. Check orientations, group spacing, legibility, and plausible tracks, especially the Valcour escape, Boston waterfront and the lake crossing at Ticonderoga. Check all names and counts before treating these as finished. No browser QA has been done at transfer.

The authoritative files are packs/*.json. Run node test-kit.cjs, node atlas.cjs check packs and node atlas.cjs build. Regenerate the tracked dist/battles/packs.js with node catalog.cjs. The build writes ignored out/. Make an offline edition with node offline.cjs Battle-Atlas.html. Check both desktop and phone layouts, navigation, playback, labels, sources and search. Update README.md, including the obsolete three-study scope and fields described below.

- Optional start is an ISO date for chronological ordering within the campaign. The three April 19 studies have explicit tie ordering in workshop.js.
- Optional review appears in the roster, overview and field guide. Add a convenient consolidated review queue keyed by study, sources and disputed fact.
- Terrain sea true uses water with optional islands as [east,south,east radius,south radius]. Unit icon ship uses one vessel per marker or child, with a side pennant. A comparison of people is distinct from a vessel count. Search includes naval, commanders, units and ship names.
- sources.json is a portable index of public links, not a claim of verification. A key such as saratoga is the independent article, wsaratoga the Wikipedia article. Additional sources include sara (NPS regiments), orisk (NPS), mahan and sea (public-domain naval histories). Reopen relevant originals. Some links are only research leads. No third-party article bodies are committed.
- Optional python3 research/revolution/draft.py reproduces the 20 drafts into an ignored research/revolution/drafts directory. This is a snapshot of the initial authoring helper with examples, not a build dependency. Do not overwrite subsequent work in packs. Review or remove the snapshot before final integration.

## Work remaining

1. Resume at Ridgefield and Burgoyne’s campaign. Check Gold Selleck Silliman against the inconsistent Ridgefield infobox. For Fort Ann, resolve the role of Long versus Gray. Include Ticonderoga 1777, Hubbardton, Fort Stanwix, Oriskany, Bennington, Freeman’s Farm and Bemis Heights through surrender. NPS confirms the British regiments at Saratoga. Keep the roles of allied Indigenous nations distinct at Oriskany.
2. Philadelphia and Hudson campaigns including Brandywine, Paoli, Germantown, Forts Clinton and Montgomery, Red Bank and Fort Mifflin. Then Monmouth, Rhode Island, frontier and western actions including Vincennes and Newtown, Penobscot, Stony Point, Savannah capture and siege.
3. Southern and Virginia campaigns through Yorktown, then late actions to peace in 1783. Include Spanish Gulf operations. Use the indexed sources as a starting list, fill geographic and chronological gaps. The two Saratoga battles and Savannah actions merit distinct scenarios.
4. Expand beyond the existing Machias, Nassau, Sullivan’s Island and Valcour studies. Include Flamborough Head, Cape Henry, Chesapeake, Atlantic and Caribbean operations, and the wider maritime conflict as appropriate. Distinguish allied or parallel conflicts from direct US involvement. Keep individual captains and squadrons visible where possible.
5. Check earlier gaps such as the Canadian campaign, first maritime encounters and New York landings. Document remaining coverage gaps. Do not claim every skirmish or every regimental roll is complete.
