# Provisional data-flow inventory - not submitted Play answers

Reviewed against the v4.01 web preparation build on 2026-11-29.

| Flow | Current implementation | Status before submission |
|---|---|---|
| Journal, photos, avatar, learning and limits | On-device IndexedDB/localStorage. No journal-upload service. | Verify native Android storage, network and backup configuration. |
| Application downloads/updates | Static files requested from website host; host sees connection data. | Confirm final hosting and Android architecture; disclose actual providers. |
| Report draft | Parent-entered text, stored separately locally; no automatic attachment. | Verify draft persistence, review and deletion on devices. |
| Optional technical report data | Version, build, content revision, parent-selected screen and optional known code. Opt-in. No automatic device fingerprint. | Check allowlist in final build. |
| Copy/download report | Explicit adult action after preview; OS clipboard/download provider may sync. | Explain choice and limits; test OS behavior. |
| Email report | Disabled until owner contact/policy configured. When enabled, opens adult's email client; sender/recipient/provider see message. | Decide policy/retention and complete relevant Play declarations. Optional does not automatically mean exempt. |
| Exports | Parent-confirmed local unencrypted backup; destination chosen outside app. | Test restore and explain exported copies are separate. |
| PIN and recovery | Salted PBKDF2 hashes in separate local key; no account or remote verification. | Test Android secure-context crypto and recovery; not legal identity verification. |
| Automatic analytics/crash uploads | Not implemented. | Ensure Android dependencies do not add them. |
| Device backups/transfers | Not controlled by this web build. | Configure and test native cloud backup and transfer rules explicitly. |

## Official sources checked

- Families: https://support.google.com/googleplay/android-developer/answer/9893335?hl=en
- Privacy policy/User Data: https://support.google.com/googleplay/android-developer/answer/10144311?hl=en
- Data Safety: https://support.google.com/googleplay/android-developer/answer/10787469?hl=en
- Review setup: https://support.google.com/googleplay/android-developer/answer/9859455?hl=en
- WebCrypto: https://developer.mozilla.org/en-US/docs/Web/API/SubtleCrypto/deriveBits
- Clipboard: https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText

Do not preselect 'no data collected' until the final Android build and optional support flow are assessed. The owner is responsible for accurate declarations. No approval is promised.
