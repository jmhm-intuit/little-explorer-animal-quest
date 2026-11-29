#!/usr/bin/env python3
"""Fail closed until owner supplied contact/retention and Android review exist.
This is a project checklist, not Google policy certification.
"""
from pathlib import Path
import json,re,sys
ROOT=Path(__file__).resolve().parents[1]
c=json.loads((ROOT/'data/publisher-config.json').read_text())
issues=[]
if not c.get('publisherName','').strip():issues.append('Supply the developer/publisher identity for the policy.')
if not re.fullmatch(r'[^\s@<>?]+@[^\s@<>?]+\.[^\s@<>?]+',c.get('supportEmail','')):issues.append('Supply a dedicated support/privacy email address; do not invent one.')
if not c.get('supportMailboxConfirmed'):issues.append('Verify that the support mailbox can receive and reply.')
if not isinstance(c.get('supportRetentionDays'),int) or c['supportRetentionDays']<=0:issues.append('Choose an enforceable support-message retention period.')
if not c.get('publisherApproved'):issues.append('Owner must review and approve the privacy policy and actual data flows.')
if not (ROOT/'docs/ANDROID-VALIDATION-COMPLETE.json').is_file():issues.append('Android packaging, permissions, backup/transfer, network, plugin and physical-device checks are not completed.')
if issues:
 print('NOT READY FOR GOOGLE PLAY SUBMISSION')
 for issue in issues:print('- '+issue)
 sys.exit(2)
print('Project prerequisites supplied. Recheck actual Play policy and final release; this is not a certification.')
