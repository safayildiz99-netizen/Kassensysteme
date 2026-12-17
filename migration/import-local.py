#!/usr/bin/env python3
"""Run locally, as the database owner; do not send the connection strings to chat."""
import getpass, os, shutil, subprocess, tempfile
from pathlib import Path
from urllib.parse import urlsplit, unquote, parse_qs

TABLES='companies users company_state customer_display_state notifications ops_settings receipt_shares restaurant_audit restaurant_cashbook restaurant_devices restaurant_layouts restaurant_orders restaurant_payments restaurant_reservations restaurant_settings restaurant_shifts roomscan_sessions trash user_ad_settings account_state backups'.split()
SOURCE_REF='uadlijkvzghxkwqgovmd'
TARGET_HOST='ep-old-darkness-bgw5iayz.c-9.eu-central-1.aws.neon.tech'

def credentials(prompt, target=False):
    p=urlsplit(getpass.getpass(prompt))
    host=p.hostname or ''
    user=unquote(p.username or '')
    if p.scheme not in ('postgres','postgresql') or not p.password or not user or not p.path.strip('/'):
        raise SystemExit('Ungültiger PostgreSQL Connection String.')
    if target and host!=TARGET_HOST:
        raise SystemExit('Falscher Neon-Host oder Pooler. Direkte URL des vorgesehenen Projekts verwenden.')
    if not target and not (host==f'db.{SOURCE_REF}.supabase.co' or (host.endswith('.pooler.supabase.com') and user.endswith('.'+SOURCE_REF) and (p.port or 5432)==5432)):
        raise SystemExit('Falsches Supabase-Projekt oder Transaction-Pooler.')
    # Do not place the URI/password in process arguments or output.
    env={k:v for k,v in os.environ.items() if not k.startswith('PG')}
    env.update(PGHOST=host,PGPORT=str(p.port or 5432),PGUSER=user,PGPASSWORD=unquote(p.password),PGDATABASE=unquote(p.path[1:]),PGSSLMODE='require',PGCONNECT_TIMEOUT='15')
    if parse_qs(p.query).get('channel_binding')==['require']: env['PGCHANNELBINDING']='require'
    return env

def run(cmd,env, capture=False):
    return subprocess.run(cmd,env=env,check=True,text=True,capture_output=capture).stdout.strip() if capture else subprocess.run(cmd,env=env,check=True)

def query(env,sql): return run(['psql','-X','-At','-v','ON_ERROR_STOP=1','-c',sql],env,True)

def counts(env):
    return query(env,' UNION ALL '.join(f"select '{t}', count(*) from public.ks_v16_{t}" for t in TABLES)).splitlines()

def main():
    for cmd in ('psql','pg_dump'):
        if not shutil.which(cmd): raise SystemExit(f'{cmd} fehlt. PostgreSQL-18-Client installieren und PATH prüfen.')
    source=credentials('Supabase Connection String (direkt oder Session Pooler): ')
    target=credentials('Neon Connection String (direkt, ohne -pooler): ',True)
    before=counts(source)
    if any(not x.endswith('|0') for x in counts(target)): raise SystemExit('Ziel enthält bereits Daten. Kein Import durchgeführt.')
    if len(before)!=21: raise SystemExit('Quellschema unvollständig.')
    with tempfile.TemporaryDirectory(prefix='ks-import-') as tmp:
        dump=Path(tmp)/'data.sql'
        run(['pg_dump','--data-only','--no-owner','--no-privileges','--table=public.ks_v16_*','--file='+str(dump)],source)
        run(['psql','-X','--single-transaction','-v','ON_ERROR_STOP=1','-f',str(dump),'-f',str(Path(__file__).with_name('neon-extra.sql'))],target)
        after=counts(target)
        if before!=after: raise SystemExit('Zeilenzahlen weichen ab. Nicht deployen; Import prüfen.')
    print('\n'.join(after)); print('Import geprüft. Noch nicht auf Produktion umstellen.')

if __name__=='__main__':
    try: main()
    except subprocess.CalledProcessError: raise SystemExit('PostgreSQL-Verbindung oder Import fehlgeschlagen. Keine erneute Ausführung ohne Prüfung.')
