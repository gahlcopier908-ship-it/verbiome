"""Package approved brand masters, engineering exports and self-contained usage documents."""
from pathlib import Path
import hashlib, io, json, os, subprocess, tempfile, zipfile
P=Path(__file__).resolve().parents[1];D=P/'dist'
version=json.loads((P/'manifest.json').read_text())['version']
files=sorted([*(P/'icons').rglob('*'),P/'brand.json',P/'docs/public/BRAND_GUIDELINES.md',P/'docs/public/BRAND_GUIDE.html',P/'docs/public/REVIEW.html'])
files=[p for p in files if p.is_file()]
prefix='verbiome-brand-v'+version.replace('.','')+'/'
buffer=io.BytesIO()
with zipfile.ZipFile(buffer,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=False) as output:
    for source in files:
        info=zipfile.ZipInfo(prefix+source.relative_to(P).as_posix(),(2026,1,1,0,0,0))
        info.create_system=0;info.external_attr=0x20;info.compress_type=zipfile.ZIP_DEFLATED
        output.writestr(info,source.read_bytes(),compresslevel=6)
payload=buffer.getvalue()
with zipfile.ZipFile(io.BytesIO(payload)) as archive:
    assert archive.testzip() is None
    assert all(i.extract_version<=20 for i in archive.infolist())
name='Verbiome_Brand_Kit_V'+version+'.zip';target=D/name;pending=target.with_suffix('.zip.part')
with pending.open('wb') as out:
    out.write(payload);out.flush();os.fsync(out.fileno())
os.replace(pending,target)
with tempfile.TemporaryDirectory(prefix='verbiome-brand-') as tmp:
    result=subprocess.run(['unzip','-q',str(target),'-d',tmp],capture_output=True,text=True)
    assert result.returncode==0,result.stderr
    root=Path(tmp)/prefix.rstrip('/')
    assert sorted(p.relative_to(root).as_posix() for p in root.rglob('*') if p.is_file())==sorted(p.relative_to(P).as_posix() for p in files)
    for source in files:assert (root/source.relative_to(P)).read_bytes()==source.read_bytes()
receipt={'file':name,'bytes':len(payload),'sha256':hashlib.sha256(payload).hexdigest(),'extracted_files':len(files),'all_bytes_match':True,'original_user_assets_preserved':True}
hash_file=D/'SHA256.txt';lines=[line for line in hash_file.read_text().splitlines() if not line.endswith('  '+name)]
hash_file.write_text('\n'.join(lines+[receipt['sha256']+'  '+name])+'\n')
report=json.loads((D/'PACKAGE_VERIFICATION.json').read_text());report['brand_kit']=receipt
(D/'PACKAGE_VERIFICATION.json').write_text(json.dumps(report,indent=2)+'\n')
assert hashlib.sha256(target.read_bytes()).hexdigest()==receipt['sha256']
print(json.dumps(receipt))
