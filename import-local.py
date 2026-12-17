#!/usr/bin/env python3
"""Owner-operated PostgreSQL data migration. No credentials in files or command arguments."""
import getpass, os, shutil, subprocess, tempfile, re, sys
from pathlib import Path
from urllib.parse import urlsplit, unquote, parse_qs
TABLES='companies users company_state customer_display_state notifications ops_settings receipt_shares restaurant_audit restaurant_cashbook restaurant_devices restaurant_layouts restaurant_orders restaurant_payments restaurant_reservations restaurant_settings restaurant_shifts roomscan_sessions trash user_ad_settings account_state backups'.split()
SOURCE_REF='uadlijkvzghxkwqgovmd'
TARGET_HOST='ep-old-darkness-bgw5iayz.c-9.eu-central-1.aws.neon.tech'

def credentials(prompt,target=False):
    p=urlsplit(getpass.getpass(prompt).strip()); host=p.hostname or ''; user=unquote(p.username or '')
    if p.scheme not in ('postgres','postgresql') or not p.password or not user or not p.path.strip('/'):
        raise SystemExit('Ungültiger PostgreSQL Connection String. Bitte die vollständige URL aus dem Dashboard verwenden.')
    if target and host!=TARGET_HOST:
        raise SystemExit('Falscher Neon-Host oder Pooler. Direkte URL des vorgesehenen Projekts verwenden.')
    if not target and not (host==f'db.{SOURCE_REF}.supabase.co' or (host.endswith('.pooler.supabase.com') and user.endswith('.'+SOURCE_REF) and (p.port or 5432)==5432)):
        raise SystemExit('Falsches Supabase-Projekt oder Transaction-Pooler.')
    env={k:v for k,v in os.environ.items() if not k.startswith('PG')}
    env.update(PGHOST=host,PGPORT=str(p.port or 5432),PGUSER=user,PGPASSWORD=unquote(p.password),PGDATABASE=unquote(p.path[1:]),PGSSLMODE='require',PGCONNECT_TIMEOUT='15')
    if parse_qs(p.query).get('channel_binding')==['require']: env['PGCHANNELBINDING']='require'
    return env

def run(cmd,env,capture=False):
    # Suppress database error detail: an import error can contain private row data.
    result=subprocess.run(cmd,env=env,text=True,stdout=subprocess.PIPE,stderr=subprocess.PIPE)
    if result.returncode:
        raise RuntimeError(f'{Path(cmd[0]).name} meldet einen Fehler (Code {result.returncode}). Keine privaten Daten werden ausgegeben.')
    return result.stdout.strip() if capture else None

def query(env,sql): return run(['psql','-X','-At','-v','ON_ERROR_STOP=1','-c',sql],env,True)
def counts(env):
    lines=query(env,' UNION ALL '.join(f"select '{t}', count(*) from public.ks_v16_{t}" for t in TABLES)).splitlines()
    result={k:int(v) for k,v in (line.split('|') for line in lines)}
    if set(result)!=set(TABLES): raise RuntimeError('Tabellenprüfung unvollständig.')
    return result

def main():
    for cmd in ('psql','pg_dump'):
        if not shutil.which(cmd): raise SystemExit(f'{cmd} fehlt. PostgreSQL-18-Client installieren und PATH prüfen.')
        version=subprocess.check_output([cmd,'--version'],text=True)
        match=re.search(r'(\d+)\.',version)
        if not match or int(match.group(1))<18: raise SystemExit(f'{cmd}: Version 18 oder neuer erforderlich.')
    print('KassenSpiel: Übertragung von Supabase nach Neon. Keine Daten werden in Supabase geändert.\n')
    source=credentials('Supabase Connection String (direkt oder Session Pooler): ')
    target=credentials('Neon Connection String (direkt, ohne -pooler): ',True)
    print('Verbindungen und Tabellen werden geprüft …',flush=True)
    before=counts(source)
    if not before['users'] or not before['companies']: raise RuntimeError('Die Quelle enthält keine Konten/Firmen. Import abgebrochen.')
    if any(counts(target).values()): raise RuntimeError('Ziel enthält Daten. Kein Import durchgeführt.')
    if query(target,"select count(*) from pg_trigger where not tgisinternal and tgrelid in (select oid from pg_class where relname in ('ks_v16_users','ks_v16_account_state'))")!='0':
        raise RuntimeError('Ziel enthält bereits Synchronisationstrigger. Kein Import durchgeführt.')
    print(f"Quelle: {before['users']} Konten, {before['companies']} Firmen, {before['backups']} Backups.")
    with tempfile.TemporaryDirectory(prefix='ks-import-') as tmp:
        dump=Path(tmp)/'data.sql'; verify=Path(tmp)/'verify.sql'; guard=Path(tmp)/'guard.sql'
        os.umask(0o077)
        # Export exactly the selected KassenSpiel tables, not other projects or the 7G2 application.
        args=['pg_dump','--data-only','--no-owner','--no-privileges','--file='+str(dump)]
        args.extend('--table=public.ks_v16_'+t for t in TABLES)
        print('Datenexport über die reguläre PostgreSQL-Verbindung …',flush=True)
        run(args,source)
        if counts(source)!=before: raise RuntimeError('Quelldaten haben sich während des Exports verändert. Kein Import durchgeführt.')
        guard.write_text('LOCK TABLE '+', '.join('public.ks_v16_'+t for t in TABLES)+' IN ACCESS EXCLUSIVE MODE;\nDO $$ BEGIN\n'+ '\n'.join(f"IF EXISTS (SELECT 1 FROM public.ks_v16_{t}) THEN RAISE EXCEPTION 'Ziel nicht leer: {t}'; END IF;" for t in TABLES)+'\nEND $$;\n')
        verify.write_text('DO $$ BEGIN\n'+'\n'.join(f"IF (SELECT count(*) FROM public.ks_v16_{t}) <> {n} THEN RAISE EXCEPTION 'Zeilenzahl stimmt nicht: {t}'; END IF;" for t,n in before.items())+'\nEND $$;\n')
        print('Import und Prüfung in einer Datenbanktransaktion …',flush=True)
        run(['psql','-X','--single-transaction','-v','ON_ERROR_STOP=1','-f',str(guard),'-f',str(dump),'-f',str(verify),'-f',str(Path(__file__).with_name('neon-extra.sql'))],target)
        after=counts(target)
        if before!=after: raise RuntimeError('Zeilenzahlen weichen nach dem Import ab. Nicht deployen.')
    print(f"\nImport erfolgreich: {after['users']} Konten, {after['companies']} Firmen, {after['backups']} Backups; 21 Tabellen geprüft.\nDie Website wurde nicht umgestellt. Erst Login in einer Vorschau testen.")

if __name__=='__main__':
    try: main()
    except (RuntimeError, ValueError, OSError) as exc:
        sys.exit(str(exc) if isinstance(exc,RuntimeError) else 'Verbindung oder Eingabe konnte nicht verarbeitet werden. Keine Zugangsdaten weitergeben.')
