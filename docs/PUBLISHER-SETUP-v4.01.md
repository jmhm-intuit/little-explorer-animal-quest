# Owner inputs before enabling reports or finalizing store policy

Email remains disabled intentionally. Do not deploy invented addresses or claim the policy is complete.

Provide:
1. Developer/publisher identity matching the future listing.
2. A dedicated working app support/privacy email (not the personal address previously used).
3. A retention period for received reports that the owner will actually enforce, and a deletion/contact process.
4. Confirmation that the mailbox receives/replies and the policy has been reviewed against the final product.

These are stored in `data/publisher-config.json`. There are no secrets in this file. Flags default to false. `supportEmail` and `publisherName` default to empty. Do not enter SMTP credentials, passwords, tokens, PINs, or signing keys here.

After approved values are supplied, rebuild with `python3 tools/build_site.py --no-dist` to regenerate `src/publisher-config.js`, the offline/public policy and cache version. A modified archive cannot be used with the supplied checksum-bound deployment helper; create a new release package/helper or commit reviewed source changes directly. The currently supplied helper is for the exact delivered archive only.

Run `python3 tools/check_publishing.py`. It SHOULD report NOT READY for this preparation release. This is a project readiness check, not an automated legal/Google certification.

Optional email handoff uses a mailto draft with an explicit parent preview and acknowledgement; the app cannot verify delivery or erase sent messages. Email is not anonymous. Reports are not automatically sent after reconnecting. No hosted feedback form is configured.

The public privacy notice must describe the final implementation. Hosting, email handling and device/OS backup are separate flows from local journal data. Play Data Safety must reflect them and any final Android plugins, not just the web source.
