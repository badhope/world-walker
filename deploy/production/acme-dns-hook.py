#!/usr/bin/env python3
import json, os, sys, time, urllib.request, urllib.error
mode = sys.argv[1] if len(sys.argv) > 1 else 'add'
acct = json.load(open('/home/ubuntu/starbridge-public/acme-dns/account.json'))
txt = os.environ.get('CERTBOT_VALIDATION', '') if mode == 'add' else ''
body = json.dumps({'subdomain': acct['subdomain'], 'txt': txt}).encode()
req = urllib.request.Request(
    'https://auth.acme-dns.io/update',
    data=body,
    headers={'Content-Type': 'application/json', 'X-Api-User': acct['username'], 'X-Api-Key': acct['password']},
    method='POST',
)
try:
    with urllib.request.urlopen(req, timeout=20) as resp:
        print('acme-dns update status:', resp.status, file=sys.stderr)
except urllib.error.HTTPError as err:
    if mode == 'clean':
        print('acme-dns cleanup skipped:', err.code, file=sys.stderr)
    else:
        raise
if mode == 'add':
    time.sleep(20)
