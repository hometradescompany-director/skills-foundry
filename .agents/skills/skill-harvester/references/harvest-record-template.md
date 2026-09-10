# Harvest record template

Copy into `docs/harvests/<source>-<date>.md`. The harvest record holds the
*interpretation*. It is deliberately a separate document from the source and from the
authored skills, so that the three never collapse into one.

```markdown
# Harvest record — <source>, <date>

## Sources

| Source | Snapshot | Access | Standing |
| --- | --- | --- | --- |
| <project name> (<id or unknown>) | <commit or unknown> | <how it was read> | known / unknown / inaccessible |

Nothing in the source was modified.

## Sweep coverage

Paths read: <list>
Paths not read: <list>          <- required; silence here reads as full coverage
Search terms used: <list>       <- makes a miss checkable

## Candidates

| Candidate | Source paths | Evidence class | Disposition | Reason |
| --- | --- | --- | --- | --- |

## Dependencies detected

| Candidate | Requires | Portable? |
| --- | --- | --- |

## Candidates deliberately not made standalone

| Candidate | Disposition | Reason |
| --- | --- | --- |

## Contradictions

| Topic | Source A says | Source B says | State |
| --- | --- | --- | --- |
|  |  |  | contradictory / reconciled |

## Not elevated

Nothing recorded here is governing truth for the source project. This document
records interpretation. <source> remains authoritative for <source>.
```

## Filling it honestly

- **Paths not read** is not optional. Omitting it turns partial coverage into an
  implied complete sweep, which is the harvesting equivalent of reporting a search
  miss as absence.
- **Search terms used** lets a later reader judge whether a miss was real or a
  vocabulary mismatch.
- **Contradictions** stay in the record even after a skill is authored. The authored
  skill picks a position; the record preserves that there was a choice.
