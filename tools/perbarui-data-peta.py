"""Perbarui cuplikan katalog untuk peta seismisitas (assets/data/seismisitas.js).

Jalankan dari folder situs:  python3 tools/perbarui-data-peta.py
Mengunduh gempa M5+ wilayah Indonesia sejak 1976 dari USGS (format CSV), lalu menulis ulang
daftar gempa. Garis zona subduksi dan Sesar Sumatra di berkas itu dipertahankan.
"""
import csv, io, json, datetime, urllib.request

URL = ('https://earthquake.usgs.gov/fdsnws/event/1/query?format=csv&minlatitude=-12&maxlatitude=8'
       '&minlongitude=92&maxlongitude=142&minmagnitude=5&starttime=1976-01-01&orderby=magnitude&limit=20000')
P = 'assets/data/seismisitas.js'

text = urllib.request.urlopen(URL, timeout=120).read().decode('utf-8')
rows = [r for r in csv.DictReader(io.StringIO(text)) if r['type'] == 'earthquake']
rows.sort(key=lambda r: -float(r['mag']))
flat = []
for r in rows:
    flat += [round(float(r['latitude']), 2), round(float(r['longitude']), 2), round(float(r['depth'])),
             round(float(r['mag']) * 10), int(r['time'][:4])]
src = open(P, encoding='utf-8').read()
head, body = src.split('window.SEISMISITAS = ', 1)
obj = json.loads(body.strip().rstrip(';'))
obj['d'] = flat
obj['meta'].update(sampai=max(r['time'] for r in rows)[:10], diunduh=datetime.date.today().isoformat(), jumlah=len(rows))
open(P, 'w', encoding='utf-8').write(head + 'window.SEISMISITAS = ' + json.dumps(obj, separators=(',', ':')) + ';\n')
print(len(rows), 'gempa ditulis ke', P)
