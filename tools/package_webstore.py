"""Prepare a root-manifest ZIP for review; this does not upload or publish anything."""
from pathlib import Path
import hashlib, io, json, os, tempfile, zipfile, subprocess

P=Path(__file__).resolve().parents[1]
D=P/'dist'
version=json.loads((P/'manifest.json').read_text())['version']
source=D/('Verbiome_V'+version+'_Release_Candidate.zip')
prefix='verbiome-v'+version.replace('.','')+'/'
payload=io.BytesIO()
expected={}
with zipfile.ZipFile(source) as source_zip, zipfile.ZipFile(payload,'w',compression=zipfile.ZIP_DEFLATED,compresslevel=6,allowZip64=False) as output:
    assert source_zip.testzip() is None
    for info in source_zip.infolist():
        if info.is_dir():
            continue
        assert info.filename.startswith(prefix)
        name=info.filename[len(prefix):]
        # Optional Python companion and demonstration/development documents are distributed separately.
        if name.startswith(('tools/','docs/')):
            continue
        data=source_zip.read(info.filename)
        expected[name]=data
        entry=zipfile.ZipInfo(name,info.date_time)
        entry.create_system=0;entry.external_attr=0x20;entry.compress_type=zipfile.ZIP_DEFLATED
        output.writestr(entry,data,compresslevel=6)
assert 'manifest.json' in expected
raw=payload.getvalue()
with zipfile.ZipFile(io.BytesIO(raw)) as z:
    assert z.testzip() is None
    assert all(i.extract_version<=20 for i in z.infolist())
    assert sorted(z.namelist())==sorted(expected)
    manifest=json.loads(z.read('manifest.json'))
    assert manifest['version']==version
    resources=[manifest['background']['service_worker'],manifest['side_panel']['default_path'],*manifest['icons'].values()]
    resources += [name for content in manifest['content_scripts'] for name in content['js']]
    assert all(name in expected for name in resources)
with tempfile.TemporaryDirectory(prefix='verbiome-webstore-') as tmp:
    archive=Path(tmp)/'review.zip';archive.write_bytes(raw)
    destination=Path(tmp)/'extracted'
    r=subprocess.run(['unzip','-q',str(archive),'-d',str(destination)],capture_output=True,text=True)
    assert r.returncode==0,r.stderr
    assert sorted(str(p.relative_to(destination)) for p in destination.rglob('*') if p.is_file())==sorted(expected)
    for name,data in expected.items():
        assert (destination/name).read_bytes()==data,name
name='Verbiome_V'+version+'_Chrome_Web_Store_Upload.zip'
target=D/name
with target.with_suffix('.zip.part').open('wb') as f:
    for i in range(0,len(raw),1024*1024):f.write(raw[i:i+1024*1024])
    f.flush();os.fsync(f.fileno())
os.replace(target.with_suffix('.zip.part'),target)
receipt={'file':name,'bytes':len(raw),'sha256':hashlib.sha256(raw).hexdigest(),'extracted_files':len(expected),'manifest_at_root':True,'all_bytes_match':True,'store_submission':'NOT_SUBMITTED','approval':'NOT_ASSESSED'}
assert hashlib.sha256(target.read_bytes()).hexdigest()==receipt['sha256']
hash_file=D/'SHA256.txt';lines=[line for line in hash_file.read_text().splitlines() if not line.endswith('  '+name)]
hash_file.write_text('\n'.join(lines+[receipt['sha256']+'  '+name])+'\n')
verification=json.loads((D/'PACKAGE_VERIFICATION.json').read_text())
verification['webstore_candidate']=receipt
(D/'PACKAGE_VERIFICATION.json').write_text(json.dumps(verification,indent=2))
print(json.dumps(receipt))
