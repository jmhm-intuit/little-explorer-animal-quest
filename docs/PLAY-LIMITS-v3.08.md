# Play allowance behavior and implementation

## Deliberate product defaults

- No surprise restriction for existing families: control is off until a parent
  explicitly enables it. Suggested 10; presets 5, 10, 15, 20; custom 1-200.
- Scope is one shared journal's adventure, not a per-child/day/OS restriction.
- Count completed questions regardless of accuracy; two tries are one question.
- There is no automatic daily or reload reset. This avoids an accidental cap
  bypass through navigating Home or switching topics.
- Saving a different number preserves the count. If it is lower than the count,
  quiz play pauses immediately. A confirmed fresh adventure explicitly resets it.
- +5/+10 extends this adventure only, not the configured limit for future ones.
- Removing the cap preserves count, question progress, photos and learning history.
- An explicit parent fresh adventure discards the unfinished round; it does not
  delete discovery data or previous learning history.
- The celebration is for completing an adventure, not for being perfect. It
  preserves access to the final explanation and promotes real-world observation.

## Persistence

`learning.playControl` contains normalized configuration, a session ID, completed
count, one-time bonus, counted round IDs and timestamps. It is distinct from the
older five-question visual session rhythm. Older journals gain an off/zero default;
old historical quiz answers are not charged to the new allowance.

Every recorded final answer and allowance increment share the same staged state
transaction. Failed storage rolls back attempts/answer state and does not consume
allowance or display false success. Duplicate final recording does not count twice.
Settings/actions verify current adult access inside the queued transaction as well
as at the UI boundary. Full backups and normalization preserve the allowance.

`quiz-limits.js` is pure logic and can run in Node tests. `play-controls.js` renders
parent controls/celebration; small hooks in the existing game enforce entry and
recording boundaries. The quiz generation algorithm/content are unchanged.

## Security and testing boundary

The existing arithmetic gate supplies casual adult friction. It is not strong
age authentication. Browser storage can be cleared/altered, different devices
have different journals, and simultaneously active browser windows have not been
validated. This is not parental device management or a promise of tamper resistance.
No remote data, email recipient, permissions, animal facts or image assets changed.
