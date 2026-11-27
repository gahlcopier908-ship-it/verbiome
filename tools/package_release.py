"""Portable deterministic install archives. No data profiles, credentials, deps or internal history."""
from pathlib import Path
import hashlib,json,zipfile,tarfile,gzip,datetime,io,os,shutil,subprocess,tempfile
P=Path(__file__).resolve().parents[1];D=P/'dist';D.mkdir(exist_ok=True)
staging=tempfile.TemporaryDirectory(prefix='verbiome-build-',dir=D);T=Path(staging.name)
version=json.loads((P/'manifest.json').read_text())['version'];prefix='verbiome-v'+version.replace('.','');epoch=int(os.environ.get('SOURCE_DATE_EPOCH','1767225600'));stamp=datetime.datetime.fromtimestamp(epoch,datetime.timezone.utc).timetuple()[:6]
files=set()
for pattern in ['*.js','*.css']:
 files.update(p for p in P.glob(pattern) if p.name not in ['popup.js','workspace.js'])
for n in ['manifest.json','brand.json','sidepanel.html','workspace.html','workbook-print.html','local-dictionary.json','README.md','README.en.md','CONFIGURATION.md','LICENSE','PRIVACY.md','THIRD_PARTY_NOTICES.md','SECURITY.md','CHANGELOG.md','CONTRIBUTING.md']:files.add(P/n)
for name in ['icons','dictionary-packs','third-party','docs/public']:files.update(p for p in (P/name).rglob('*') if p.is_file())
for n in ['tools/local_tts_server.py','tools/requirements-local-tts.txt']:files.add(P/n)
files=sorted(files);assert all(p.is_file() for p in files)
relative=[p.relative_to(P).as_posix() for p in files];assert all(n.isascii() and not n.startswith('/') and '..' not in Path(n).parts for n in relative)
assert not any(any(x in Path(n).parts for x in ['node_modules','.git','test-results']) for n in relative)
names=['Verbiome_V'+version+'_Release_Candidate.zip','Verbiome_V'+version+'_Release_Candidate.tar.gz'];zp,tp=[T/n for n in names]
folders=sorted({prefix+'/'}|{prefix+'/'+str(Path(n).parent).replace('\\','/')+'/' for n in relative if str(Path(n).parent)!='.'}|{prefix+'/'+str(a).replace('\\','/')+'/' for n in relative for a in Path(n).parents if str(a)!='.'})
zip_buffer=io.BytesIO()
with zipfile.ZipFile(zip_buffer,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=False) as z:
 for name in folders:
  info=zipfile.ZipInfo(name,stamp);info.create_system=0;info.external_attr=0x10;info.compress_type=zipfile.ZIP_STORED;z.writestr(info,b'')
 for p,n in zip(files,relative):
  info=zipfile.ZipInfo(prefix+'/'+n,stamp);info.create_system=0;info.external_attr=0x20;info.compress_type=zipfile.ZIP_DEFLATED;z.writestr(info,p.read_bytes(),compresslevel=6)
zip_payload=zip_buffer.getvalue();tar_buffer=io.BytesIO()
with gzip.GzipFile(filename='',mode='wb',fileobj=tar_buffer,mtime=0,compresslevel=6) as gz,tarfile.open(fileobj=gz,mode='w',format=tarfile.USTAR_FORMAT) as tar:
 for name in folders:
  info=tarfile.TarInfo(name.rstrip('/'));info.type=tarfile.DIRTYPE;info.mode=0o755;info.mtime=epoch;tar.addfile(info)
 for p,n in zip(files,relative):
  value=p.read_bytes();info=tarfile.TarInfo(prefix+'/'+n);info.size=len(value);info.mode=0o644;info.mtime=epoch;tar.addfile(info,io.BytesIO(value))
tar_payload=tar_buffer.getvalue()
def atomic_bytes(target,data):
 pending=target.with_suffix(target.suffix+'.part')
 with pending.open('wb') as f:
  for i in range(0,len(data),1024*1024):f.write(data[i:i+1024*1024])
  f.flush();os.fsync(f.fileno())
 os.replace(pending,target)
atomic_bytes(zp,zip_payload);atomic_bytes(tp,tar_payload)
with zipfile.ZipFile(io.BytesIO(zip_payload)) as z:assert z.testzip() is None;assert all(i.extract_version<=20 for i in z.infolist())

for kind,archive in [('zip',zp),('tar',tp)]:

 with tempfile.TemporaryDirectory(prefix='verbiome-package-check-') as tmp:
  destination=Path(tmp)
  executable=shutil.which('unzip' if kind=='zip' else 'tar')
  if executable:
   cmd=[executable,'-q',str(archive),'-d',tmp] if kind=='zip' else [executable,'-xzf',str(archive),'-C',tmp]
   r=subprocess.run(cmd,capture_output=True,text=True);assert r.returncode==0,r.stderr
  elif kind=='zip':
   with zipfile.ZipFile(archive) as z:z.extractall(destination)
  else:
   with tarfile.open(archive,'r:gz') as t:t.extractall(destination,filter='data')
  root=destination/prefix;assert sorted(p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file())==relative
  for p,n in zip(files,relative):assert (root/n).read_bytes()==p.read_bytes(),n

payloads={zp.name:zip_payload,tp.name:tar_payload}
receipts=[{'file':a.name,'bytes':len(payloads[a.name]),'sha256':hashlib.sha256(payloads[a.name]).hexdigest(),'extracted_files':len(files),'all_bytes_match':True} for a in [zp,tp]]
(T/'SHA256.txt').write_text(''.join(r['sha256']+'  '+r['file']+'\n' for r in receipts))
(T/'PACKAGE_VERIFICATION.json').write_text(json.dumps({'version':version,'reproducible_epoch':epoch,'format':'ZIP2 ASCII / USTAR gzip with fixed timestamps','archives':receipts,'installed_files':relative},indent=2))

# Revalidate complete bytes immediately before atomic publication; never expose in-progress ZIPs.
with zipfile.ZipFile(io.BytesIO(zip_payload)) as z:assert z.testzip() is None
for name in names:atomic_bytes(D/name,payloads[name])
for name in ['SHA256.txt','PACKAGE_VERIFICATION.json']:os.replace(T/name,D/name)
for r in receipts:
 archive=D/r['file'];assert archive.stat().st_size==r['bytes'];assert hashlib.sha256(archive.read_bytes()).hexdigest()==r['sha256']
staging.cleanup()
print(json.dumps({'version':version,'archives':receipts,'publication':'validated temporary files atomically renamed; final bytes rechecked'}))
