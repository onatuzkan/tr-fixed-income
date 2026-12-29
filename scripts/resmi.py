"""Resmi istatistikleri çeker: TCMB EVDS, TCMB ihale dosyası, Hazine duyuruları, SPK bülteni.
Çalıştırma: python3 scripts/resmi.py   (gerekli: pip install xlrd pypdf)
Bir kaynak yanıt vermezse o dosyanın eski hali korunur ve çıkış kodu 1 olur."""
import datetime as dt, html, io, json, pathlib, re, subprocess, sys, threading
from concurrent.futures import ThreadPoolExecutor as Havuz
import pypdf, xlrd

KOK = pathlib.Path(__file__).resolve().parent.parent / 'data'
BUGUN = dt.date.today()
EVDS = 'https://evds3.tcmb.gov.tr/igmevdsms-dis'
IHALE_XLS = 'https://www.tcmb.gov.tr/wps/wcm/connect/cec5b20d-a56f-4bcd-85af-610a02f43468/SatimIhaleleri+%284%29.xls?MOD=AJPERES'

def al(*a, sure=60):
    for _ in range(3):
        r = subprocess.run(['curl', '-sSL', '--fail', '-m', str(sure), '-A', 'Mozilla/5.0', *a], capture_output=True)
        if r.returncode == 0: return r.stdout
    raise RuntimeError(f'{a[-1][:120]}: {r.stderr.decode()[:160]}')

def yaz(ad, veri):
    (KOK / ad).write_text(json.dumps(veri, ensure_ascii=False, separators=(',', ':')) + '\n', encoding='utf8')
    print(ad, (KOK / ad).stat().st_size // 1024, 'KB')

def tarih(s):  # "29-12-2026" ya da "2026-11"
    p = s.split('-'); return f'{p[2]}-{p[1]}-{p[0]}' if len(p) == 3 else s

def evds(kodlar, bas, siklik, ondalik=4):
    """siklik: 1 günlük, 2 iş günü, 3 haftalık, 5 aylık"""
    n = len(kodlar)
    g = dict(type='json', series='-'.join(kodlar), aggregationTypes='-'.join(['last'] * n), formulas='-'.join(['0'] * n),
             startDate=bas.strftime('%d-%m-%Y'), endDate=BUGUN.strftime('%d-%m-%Y'), frequency=str(siklik), decimalSeperator='.', decimal=str(ondalik),
             dateFormat='0', lang='tr', yon=None, sira=None, ozelFormuller=[], groupSeperator=False, isRaporSayfasi=False)
    d = json.loads(al('-H', 'Content-Type: application/json', '-d', json.dumps(g), EVDS + '/fe'))['items']
    return {k: [[tarih(x['Tarih']), float(x[k.replace('.', '_')])] for x in d if x.get(k.replace('.', '_')) not in (None, '')] for k in kodlar}

SERI = {  # ad: (kod, sıklık, başlangıç yılı, çarpan)
    'tlref': ('TP.BISTTLREF.ORAN', 2, 2022, 1), 'tlrefEndeks': ('TP.BISTTLREF.KAPANIS', 2, 2022, 1),
    'aofm': ('TP.APIFON4', 2, 2022, 1), 'netFonlama': ('TP.APIFON3', 2, 2022, 1), 'usd': ('TP.DK.USD.A', 2, 2022, 1),
    'krediIhtiyac': ('TP.KTF10', 3, 2022, 1), 'krediTasit': ('TP.KTF11', 3, 2022, 1), 'krediKonut': ('TP.KTF12', 3, 2022, 1), 'krediTicari': ('TP.KTF18', 3, 2022, 1),
    'mev1': ('TP.TRY.MT01', 3, 2022, 1), 'mev3': ('TP.TRY.MT02', 3, 2022, 1), 'mev6': ('TP.TRY.MT03', 3, 2022, 1), 'mev12': ('TP.TRY.MT04', 3, 2022, 1), 'mev12u': ('TP.TRY.MT05', 3, 2022, 1), 'mevTop': ('TP.TRY.MT06', 3, 2022, 1),
    'yabStok': ('TP.MKNETHAR.M2', 3, 2022, 1), 'yabAkim': ('TP.MKNETHAR.M8', 3, 2022, 1),
    'dibs': ('TP.DIBSYAZDEG.ST', 3, 2022, 1), 'dibsTcmb': ('TP.DIBSYAZDEG.S121', 3, 2022, 1), 'dibsBanka': ('TP.DIBSYAZDEG.S122', 3, 2022, 1), 'dibsFon': ('TP.DIBSYAZDEG.S1234', 3, 2022, 1),
    'dibsSigorta': ('TP.DIBSYAZDEG.S128', 3, 2022, 1), 'dibsEmeklilik': ('TP.DIBSYAZDEG.S129', 3, 2022, 1), 'dibsHane': ('TP.DIBSYAZDEG.S14', 3, 2022, 1), 'dibsYabanci': ('TP.DIBSYAZDEG.S2', 3, 2022, 1),
    'dibsKisa': ('TP.DIBSVADE.C3.ST', 3, 2022, 1), 'dibsUzun': ('TP.DIBSVADE.C4.ST', 3, 2022, 1),
    'ozelFirma': ('TP.YIOSBAYAZDEG.S11T', 3, 2022, 1), 'ozelBanka': ('TP.YIOSBAYAZDEG.S122T', 3, 2022, 1), 'ozelDiger': ('TP.YIOSBAYAZDEG.S125T', 3, 2022, 1),
    'ebPiyasa': ('TP.EBONDPIYDEG.ST', 3, 2022, 1), 'ebYazili': ('TP.EBONDYAZDEG.ST', 3, 2022, 1),
    'eurobond': ('TP.EBONDVADE.C8.ST', 3, 2022, 1), 'eurobondUsd': ('TP.EBONDVADE.C5.ST', 3, 2022, 1), 'eurobondEur': ('TP.EBONDVADE.C6.ST', 3, 2022, 1), 'eurobondJpy': ('TP.EBONDVADE.C7.ST', 3, 2022, 1),
    'tufe': ('TP.GENENDEKS.T1', 5, 2017, 1), 'bekPiyasa': ('TP.ENFBEK.PKA12ENF', 5, 2022, 1), 'bekReel': ('TP.ENFBEK.IYA12ENF', 5, 2022, 1), 'bekHane': ('TP.ENFBEK.HBA12ENF', 5, 2022, 1),
    'icBorc': ('TP.KB.A09', 5, 2017, 1),
    # TCMB masası: analitik bilanço (milyar TL), rezerv ve pozisyonlar (milyon ABD doları), piyasa işlemleri (milyar TL)
    **{ad: (f'TP.AB.{k}', 2, 2022, 1e-6) for ad, k in dict(abAktif='A01', abDis='A02', abIc='A03', abDeger='A08', abDovYuk='A10', abDisYuk='A11', abKamuDov='A13', abBankaDov='A14', abMbPara='A15', abRezPara='A16', abEmisyon='A17', abZk='A19', abSerbest='A20', abApi='A24', abKamu='A25', abDibs='A051').items()},
    'rezAltin': ('TP.AB.C1', 3, 2022, 1), 'rezDoviz': ('TP.AB.C2', 3, 2022, 1),
    'swapAl': ('TP.SWAPTEKTAR.TOTALSTOKALIMYONLU', 2, 2022, 1), 'swapSat': ('TP.SWAPTEKTAR.TOTALSTOKSATIMYONLU', 2, 2022, 1), 'vadeliDov': ('TP.TLUZVADDOV.S3', 2, 2022, 1),
    'apiFon': ('TP.APIFON1.TOP', 2, 2022, 1e-3), 'apiFonIhale': ('TP.APIFON1.IHA', 2, 2022, 1e-3), 'apiSter': ('TP.APIFON2.TOP', 2, 2022, 1e-3),
    'bistRepoHacim': ('TP.IHBAP', 2, 2022, 1e-9),
    'dlRezerv': ('TP.REZVARPD.K1', 5, 2022, 1), 'dlAltinOns': ('TP.REZVARPD.K11', 5, 2022, 1), 'dlKredi': ('TP.DOVVARNC.K1', 5, 2022, 1), 'dlKredi1': ('TP.DOVVARNC.K3', 5, 2022, 1), 'dlKredi3': ('TP.DOVVARNC.K4', 5, 2022, 1), 'dlKredi12': ('TP.DOVVARNC.K5', 5, 2022, 1),
    'dlVadeli': ('TP.DOVVARNC.K14', 5, 2022, 1), 'dlVadeli1': ('TP.DOVVARNC.K16', 5, 2022, 1), 'dlVadeli3': ('TP.DOVVARNC.K17', 5, 2022, 1), 'dlVadeli12': ('TP.DOVVARNC.K18', 5, 2022, 1),
    **{f'pf{u}': (f'TP.BISPOLFAIZ.{u}', 5, 2022, 1) for u in 'TUR USA XM GBR JPN BRA MEX ZAF IND POL HUN CHN'.split()},
}

def istatistik():
    grup = {}
    for ad, (kod, s, y, _) in SERI.items(): grup.setdefault((s, y), []).append((ad, kod))
    cikti = {'cekim': str(BUGUN), 'seri': {}}
    def cek(i):
        (s, y), l = i
        return l, evds([k for _, k in l], dt.date(y, 1, 1), s), s
    parca = [((k), v[i:i + 8]) for k, v in grup.items() for i in range(0, len(v), 8)]
    for l, r, s in Havuz(4).map(cek, parca):
        for ad, kod in l:
            if not r[kod]: print('BOŞ SERİ', ad, kod)
            cikti['seri'][ad] = {'kod': kod, 'v': r[kod] if SERI[ad][3] == 1 else [[t, round(v * SERI[ad][3], 2)] for t, v in r[kod]]}
    yaz('evds.json', cikti)

def fiyatlar():
    """Bugün işlem gören itfa edilmemiş kıymetlerin son 12 aylık resmi günlük değerleri (hafta içi)."""
    son = sorted((KOK / 'tcmb').glob('????-??-??.csv'))[-1]
    kodlar = [l.split(',')[0] for l in son.read_text().split('\n')[1:] if l.strip()]
    liste = json.loads(al(EVDS + '/serieList/fe/type=json&code=bie_pydibs')); var = {x['SERIE_CODE'] for x in liste}
    kodlar = [k for k in kodlar if 'TP.' + k in var]
    gun = BUGUN - dt.timedelta(days=370)
    ist = [f'TP.{k}' for k in kodlar] + [f'TP.{k}.ORAN' for k in kodlar if f'TP.{k}.ORAN' in var]
    # sabit kuponlu tahvillerin anapara/kupon parçaları (strip): her vade için bir seri, eğri geçmişi bunlardan kurulur
    par = {}
    for x in liste:
        m = re.fullmatch(r'TP\.(TRT(\d\d)(\d\d)(\d\d)([KA])\d\d)', x['SERIE_CODE'])
        if not m or not re.search(r'\(\d+T2[KA]\d*\)\s*$', x['SERIE_NAME']): continue
        t = dt.date(2000 + int(m[4]), int(m[3]), int(m[2])); b = re.search(r'\( (\d\d)\.(\d\d)\.(\d{4})', x['SERIE_NAME'])
        if t > gun: par.setdefault(t, []).append((m[5] != 'A', b and f'{b[3]}{b[2]}{b[1]}' or '9', m[1]))
    strip, once = {}, None
    for t in sorted(par):
        ara = 6 if (t - BUGUN).days < 400 else 40 if (t - BUGUN).days < 1500 else 80
        if once and (t - once).days < ara: continue
        strip[t] = sorted(par[t])[0][2]; once = t
    ist += [f'TP.{k}' for k in strip.values()] + [f'TP.{k}.ORAN' for k in strip.values() if k[9] == 'K' and f'TP.{k}.ORAN' in var]
    top = {}
    for r in Havuz(4).map(lambda i: evds(ist[i:i + 16], gun, 1), range(0, len(ist), 16)): top.update(r)
    hafta = lambda s: dt.date.fromisoformat(s).weekday() < 5
    tarihler = sorted({t for v in top.values() for t, _ in v if hafta(t)})
    f, o = {}, {}
    for k in kodlar:
        m = dict(top[f'TP.{k}'])
        ilk = next((i for i, t in enumerate(tarihler) if t in m), None)
        if ilk is None: continue
        f[k] = [ilk] + [round(m[t], 3) if t in m else None for t in tarihler[ilk:]]
        # kupon oranı yalnızca değiştiği günlerde yazılır
        d = []
        for t, v in top.get(f'TP.{k}.ORAN', []):
            if not d or d[-1][1] != v: d.append([t, v])
        o[k] = d
    df = {}
    for t, k in strip.items():
        m = dict(top[f'TP.{k}']); q = 100 if k[9] == 'A' else next((v for _, v in top.get(f'TP.{k}.ORAN', [])[::-1] if v), None)
        if not q: continue
        ilk = next((i for i, g in enumerate(tarihler) if g in m), None)
        if ilk is not None: df[str(t)] = [ilk] + [round(m[g] / q, 5) if g in m and g < str(t) else None for g in tarihler[ilk:]]
    yaz('gecmis.json', {'cekim': str(BUGUN), 'gun': tarihler, 'fiyat': f, 'oran': o, 'strip': df})

sayi = lambda x: float(str(x).replace(',', '').replace('*', '').strip() or 0) if str(x).replace(',', '').replace('*', '').replace('.', '').strip().replace('-', '').isdigit() else None
def gunu(x):
    if isinstance(x, float): return str(xlrd.xldate_as_datetime(x, 0).date())
    m = re.match(r'\s*(\d\d?)\.(\d\d?)\.(\d{2,4})', str(x))
    return f'{int(m[3]) % 100 + 2000}-{int(m[2]):02}-{int(m[1]):02}' if m else None

def ihaleler():
    kod = {}  # TCMB kısa tanımı (61T2 gibi): ihalenin sabit mi değişken mi olduğunu gösterir, 2021'den beri tam
    for g in ('bie_pydibsarsiv', 'bie_pydibs'):
        for x in json.loads(al(EVDS + '/serieList/fe/type=json&code=' + g)):
            m = re.match(r'TP\.(TR\w{10})(\.ORAN)?$', x['SERIE_CODE']); q = re.search(r'\((\d+[TDB]\w*)\)\s*$', x['SERIE_NAME'])
            if m and q: kod[m[1]] = q[1]
    s = xlrd.open_workbook(file_contents=al(IHALE_XLS)).sheets()[0]; r = []
    for i in range(14, s.nrows):
        v = s.row_values(i)
        if not isinstance(v[0], float) or not str(v[2]).startswith('TR'): continue
        t, valor, vade = gunu(v[4]), gunu(v[5]), gunu(v[6])
        if not (t and valor and vade): continue
        mn = lambda x: None if sayi(x) is None else round(sayi(x) / 1e6, 1)
        r.append([int(v[0]), str(v[2]).strip(), str(v[3]).strip(), t, valor, vade, *[mn(v[k]) for k in (7, 8, 9, 10, 11, 12)], sayi(v[13]), sayi(v[14]), sayi(v[16]), sayi(v[20]), sayi(v[24]), kod.get(str(v[2]).strip())])
    r.sort(key=lambda x: (x[3], x[0])); assert len(r) > 1000, len(r)
    yaz('ihale.json', {'cekim': str(BUGUN), 'alan': 'no isin doviz ihale valor vade teklif kabul kamu rot ek hasilat fiyat basit bilesik enyuksek endusuk kod'.split(), 'satir': r})

AY = {a: i + 1 for i, a in enumerate('ocak şubat mart nisan mayıs haziran temmuz ağustos eylül ekim kasım aralık'.split())}
kucuk = lambda s: s.replace('İ', 'i').replace('I', 'ı').lower()
def trgun(s):
    m = re.match(r'(\d{1,2}) (\S+) (\d{4})', s); return f'{m[3]}-{AY[kucuk(m[2])]:02}-{int(m[1]):02}'
nokta = lambda s: '-'.join(reversed([p.zfill(2) for p in s.split('.')]))
tr = lambda s: float(s.replace('.', '').replace(',', '.'))
duz = lambda h: re.sub(r'\s+', ' ', html.unescape(re.sub('<[^>]+>', ' ', h))).strip()
pdf = lambda u: '\n'.join(p.extract_text() for p in pypdf.PdfReader(io.BytesIO(al(u))).pages)

def hazine():
    P = []
    for n in range(1, 9):
        try: q = json.loads(al('-G', 'https://www.hmb.gov.tr/portal/v2//posts', '-d', 'categories=35', '-d', 'per_page=100', '-d', f'page={n}', '-d', f'after={BUGUN.year - 1}-01-01T00:00:00', '-d', '_fields=id,date,title,content'))
        except RuntimeError: break
        P += q
        if len(q) < 100: break
    for p in P:
        p['t'] = duz(p['title']['rendered']); p['x'] = duz(p['content']['rendered']); p['l'] = re.findall(r'https?://[^"\' ]+?\.pdf', p['content']['rendered'])
    kaynak = lambda p: p['l'][0] if p['l'] else 'https://www.hmb.gov.tr/duyuru/' + str(p['id'])
    c = {'cekim': str(BUGUN), 'dogrudan': [], 'ihaleSonuc': {}, 'duyuru': [[p['date'][:10], p['t'], p['l'][0] if p['l'] else None] for p in P if re.search('hra[cç]|hale|Borçlanma|Finansman Programı', p['t'])][:60]}
    # doğrudan satışlar
    for p in P:
        x = p['x']
        if not re.search(r'Sonuc|Sonuç', p['t']) or 'ISIN' not in x: continue
        g = re.search(r'(\d{1,2} \S+ \d{4}) tarihinde', x); v = re.search(r'(\d{1,2} \S+ \d{4}) valörlü', x); i = re.search(r'(\d{1,2} \S+ \d{4}) itfa', x)
        ort = [trgun(g[1]), trgun(v[1]), trgun(i[1])]
        if 'kilogram' in x:
            for m in re.finditer(r'(TR\w{10}) ISIN kodlu 6 ayda bir %([\d,]+) \S+ ödemeli ([\d.]+) kilogram', x): c['dogrudan'].append([*ort, m[1], 'Altın tahvili' if m[1][2] == 'T' else 'Altına dayalı kira sertifikası', tr(m[3]), 'kg altın', tr(m[2])])
        elif re.search('ABD doları|avro', x):
            b = 'mn EUR' if 'avro' in x else 'mn USD'; ad = 'Avro' if 'avro' in x else 'ABD doları'
            isin = re.findall(r'(TR\w{10}) ISIN', x); mik = re.findall(r'([\d.]+),00 (?:ABD doları|avro) tutarında (?:ABD doları|avro) cinsi', x) or re.findall(r'([\d.]+),00 (?:ABD doları|avro) tutarında', x)
            for k, m in zip(isin, mik): c['dogrudan'].append([*ort, k, f'{ad} cinsi ' + ('tahvil' if k[2] == 'T' else 'kira sertifikası'), tr(m) / 1e6, b, None])
        else:
            m = re.search(r'([\d.]+),00 TL tutarında', x); k = re.search(r'(TR\w{10}) ISIN', x)
            c['dogrudan'].append([*ort, k[1], 'TLREFK endeksli kira sertifikası' if 'TLREFK' in x else 'Sabit kira sertifikası', tr(m[1]) / 1e6, 'mn TL', None])
    c['dogrudan'].sort(reverse=True)
    # ihale sonuç duyuruları: katılımcı payları, teklif karşılama, ihraç sonrası stok
    son = [p for p in P if 'halelerin Sonuçlarına' in p['t'] or 'halenin Sonuçlarına' in p['t']]
    son = [p for p in son if p['date'] >= str(BUGUN - dt.timedelta(days=370)) and p['l']]
    for p, x in zip(son, Havuz(6).map(lambda p: pdf(p['l'][0]), son)):
        for b in re.split(r'(?=Genel Bilgiler)', x):
            no = re.search(r'İhale No : (\d+)', b); tan = re.search(r'Senet Tanımı : (.+?)(?: Ortalama Yıllık| En |\n)', b)
            if not no: continue
            o = lambda k: (lambda m: [tr(m[1]), tr(m[2]), tr(m[3])] if m else None)(re.search(re.escape(k) + r'\s*([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)', b))
            st = re.search(r'İhraç Sonrası Stok :\s*([\d.,]+)', b)
            c['ihaleSonuc'][no[1]] = {'ad': tan[1].strip() if tan else None, 'tip': (re.search(r'İhraç Tipi : (\S+ İhraç)', b) or [0, None])[1], 'toplam': o('Toplam :'), 'ihale': o('İhale :'), 'rot': o('ROT :'),
                'stok': tr(st[1]) if st else None, 'pay': [tr(m[1]) for m in re.finditer(r'\s\d\. ([\d,]+)%', b)][:5], 'url': p['l'][0], 'tarih': p['date'][:10]}
    # iç borçlanma stratejisi
    sp = next(p for p in P if 'İç Borçlanma Stratejisi' in p['t']); x = pdf(sp['l'][0]); aylar = re.findall(r'\(Milyar ₺\)(.+)', x)[0]
    ay = [' '.join(m) for m in re.findall(r'([A-ZŞ][a-zıüğşöçı]+) (\d{4})', aylar)]
    sat = lambda k: [tr(v) for v in re.search(re.escape(k) + r' ([\d.,-]+) ([\d.,-]+) ([\d.,-]+)', x).groups()]
    kal = [('odeme', 'Ödemeler'), ('ic', 'İç Borç Servisi'), ('dis', 'Dış Borç Servisi'), ('disi', 'Borçlanma Dışı Kaynaklar (2)(3)'), ('borc', '   İç Borçlanma'), ('ihale', 'Piyasadan İhale Yoluyla İç Borçlanma'), ('dogrudan', 'Doğrudan Satışlar (4)'), ('kamu', 'Kamuya Satışlar')]
    itfa = [[nokta(m[1]), *[tr(m[k]) for k in (2, 3, 4)]] for m in re.finditer(r'^(\d{1,2}\.\d{2}\.\d{4}) ([\d.]+) ([\d.]+) ([\d.]+)\s*$', x, re.M)]
    tak = [[nokta(m[1]), nokta(m[2]), nokta(m[3]), m[4].strip(), int(m[5]), m[6].strip()] for m in re.finditer(r'(\d{1,2}\.\d{2}\.\d{4}) (\d{1,2}\.\d{2}\.\d{4}) (\d{1,2}\.\d{2}\.\d{4}) (.+?) [\d,]+ (?:Yıl|Ay) / (\d+) Gün (.+)', x)]
    c['strateji'] = {'ad': sp['t'], 'tarih': sp['date'][:10], 'url': sp['l'][0], 'aylar': ay, 'tablo': {k: sat(a) for k, a in kal}, 'itfa': itfa, 'takvim': tak}
    # yurt dışı ihraçlar: yılın son sonuç duyurusundaki özet tablo
    dp = next(p for p in P if re.search(r'Tahvil İhracının Sonucuna', p['t']) and p['l']); x = pdf(dp['l'][0]); d = []
    for m in re.finditer(r'(\d\d\.\d\d\.\d{4}) (ABD [Dd]oları|Avro)(\**) ([\d,]+) milyar\s+(\d\d\.\d\d\.\d{4}) ([\d,]+) ([\d,]+) ([\d,]+) (UST|MS) \+ ([\d,]+) bp', x):
        kira = 'Kira Sertifikası İhraçları' in x[:m.start()]
        d.append([nokta(m[1]), 'USD' if 'ABD' in m[2] else 'EUR', tr(m[4]), nokta(m[5]), tr(m[6]), tr(m[7]), tr(m[8]), m[9], tr(m[10]), 'Kira sertifikası' if kira else 'ESG tahvil' if m[3] else 'Tahvil'])
    top = re.search(r'toplam\s+([\d,]+) milyar ABD doları', x)
    c['disari'] = {'tarih': dp['date'][:10], 'url': dp['l'][0], 'toplam': tr(top[1]) if top else None, 'satir': d}
    st = next(p for p in P if 'Merkezi Yönetim Borç Stoku' in p['t']); m = re.search(r'itibarıyla ([\d.,]+) milyar TL.*? ([\d.,]+) milyar TL tutarındaki kısmı Türk Lirası cinsi, ([\d.,]+) milyar', st['x'])
    c['stok'] = {'ad': st['t'], 'tarih': trgun(st['t']), 'toplam': tr(m[1]), 'tl': tr(m[2]), 'doviz': tr(m[3])}
    seri = []
    for p in P:
        m = 'Merkezi Yönetim Borç Stoku' in p['t'] and re.search(r'itibarıyla ([\d.,]+) milyar TL.*? ([\d.,]+) milyar TL tutarındaki kısmı Türk Lirası cinsi, ([\d.,]+) milyar', p['x'])
        if m: seri.append([trgun(p['t']), tr(m[1]), tr(m[2]), tr(m[3])])
    c['stokSeri'] = sorted(seri)
    fp = next(p for p in P if 'Hazine Finansman Programı' in p['t']); x = pdf(fp['l'][0])
    u = lambda k: [tr(v) for v in re.search(re.escape(k) + r'(?:\s*\(\d\))?\s+([\d.,]+)\s+([\d.,]+)\s+([\d.,]+)', x).groups()]
    c['program'] = {'ad': fp['t'], 'tarih': fp['date'][:10], 'url': fp['l'][0], 'servis': u('I- TOPLAM BORÇ SERVİSİ'), 'icServis': u('İç Borç Servisi'), 'disServis': u('Dış Borç Servisi'), 'borc': u('Toplam Borçlanma'), 'ic': u('İç Borçlanma'), 'dis': u('Dış Borçlanma')}
    assert itfa and tak and d and c['ihaleSonuc'] and c['dogrudan']
    yaz('hazine.json', c)

def eurobond():
    """Hazine'nin yurt dışı tahvil ve kira sertifikası ihraçları: sonuç duyurularındaki yıllık özet tablolar. Eski yıllar değişmediği için dosyada birikir."""
    yol = KOK / 'eurobond.json'; eski = json.loads(yol.read_text(encoding='utf8')) if yol.exists() else {'satir': []}
    bas = f'{BUGUN.year - 1}-01-01' if len(eski['satir']) > 15 else '2021-01-01'; P = []
    for n in range(1, 16):
        try: q = json.loads(al('-G', 'https://www.hmb.gov.tr/portal/v2//posts', '-d', 'categories=35', '-d', 'per_page=100', '-d', f'page={n}', '-d', f'after={bas}T00:00:00', '-d', '_fields=id,date,title,content'))
        except RuntimeError: break
        P += q
        if len(q) < 100: break
    S = {(r[0], r[3]): r for r in eski['satir']}; say = 0
    P = [p for p in P if re.search(r'Tarihli .*(Tahvil|Kira Sertifikası) İhrac.*Sonucuna', duz(p['title']['rendered']))]
    for p in sorted(P, key=lambda p: p['date']):
        l = re.findall(r'https?://[^"\' ]+?\.pdf', p['content']['rendered'])
        if not l: continue
        try: x = re.sub(r'[ \t]+', ' ', pdf(l[0])); say += 1
        except RuntimeError: continue  # eski duyurulardan bazılarının dosyası kaldırılmış; tablo yılın sonraki duyurusunda yine var
        for m in re.finditer(r'(\d\d\.\d\d\.\d{4}) (ABD [Dd]oları|Avro|Dolar)(\**) ?([\d,]+) milyar\s+(\d\d\.\d\d\.\d{4}) ([\d,]+) ([\d,]+) ([\d,]+) (UST|MS) ?\+ ?([\d,]+) ?bp', x):
            kup, fiy, get = tr(m[6]), tr(m[7]), tr(m[8]); once = S.get((nokta(m[1]), nokta(m[5])))
            tur = 'Kira sertifikası' if 'Kira Sertifikası İhracının' in duz(p['title']['rendered']) and nokta(m[1]) >= p['date'][:10] else 'ESG tahvil' if m[3] or ('eşil' in duz(p['title']['rendered']) and nokta(m[1]) >= p['date'][:10]) else 'Tahvil'
            S[(nokta(m[1]), nokta(m[5]))] = [nokta(m[1]), 'EUR' if m[2] == 'Avro' else 'USD', tr(m[4]), nokta(m[5]), kup, fiy, get, m[9], tr(m[10]), once[9] if once and tur == 'Tahvil' else tur]
    assert say and len(S) >= 7
    yaz('eurobond.json', {'cekim': str(BUGUN), 'satir': sorted(S.values())})

def tablo2(u):
    r = [[duz(c) for c in re.findall(r'<t[dh].*?</t[dh]>', x, re.S)] for x in re.findall(r'<tr.*?</tr>', al(u).decode('utf8', 'ignore'), re.S)]
    return next(x for x in r if re.match(r'\d{1,2}/\d{1,2}/20\d\d$', x[0]))

def politika():
    def tablo(yol):
        h = al('https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Temel+Faaliyetler/Para+Politikasi/Merkez+Bankasi+Faiz+Oranlari/' + yol).decode('utf8', 'ignore')
        return [[s for s in (duz(c) for c in re.findall(r'<t[dh].*?</t[dh]>', r, re.S))] for r in re.findall(r'<tr.*?</tr>', h, re.S)]
    f = lambda s: float(s.replace(',', '.')) if re.fullmatch(r'[\d.,]+', s) else None
    def oku(yol):
        r = []
        for c in tablo(yol):
            if c and re.fullmatch(r'\d\d\.\d\d\.\d{2,4}', c[0]):
                g = c[0].split('.'); r.append([f'{int(g[2]) % 100 + 2000}-{g[1]}-{g[0]}', *[f(v) for v in c[1:3]]])
        return sorted(r)
    hafta = [[a, c if c is not None else b] for a, b, c in oku('1+Hafta+Repo')]; gece = oku('faiz-oranlari')
    assert len(hafta) > 10 and len(gece) > 10
    T = 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/'
    hucre, olay = [], []
    for r in re.findall(r'<tr.*?</tr>', al(T + 'Duyurular/Takvim').decode('utf8', 'ignore'), re.S):
        h = [duz(c) for c in re.findall(r'<t[dh].*?</t[dh]>', r, re.S)]
        if h and re.match(r'\d{1,2} \S+ 20\d\d', h[0]): hucre.append(trgun(h[0])); olay += [[trgun(x), a] for x, a in zip(h, ('PPK kararı', 'PPK toplantı özeti', 'Enflasyon Raporu', 'Finansal İstikrar Raporu')) if re.match(r'\d{1,2} \S+ 20\d\d', x)]
    kk = tablo2(T + 'Istatistikler/Bankacilik+Verileri/Kredi_Karti_Islemlerinde_Uygulanacak_Azami_Faiz_Oranlari')
    assert hucre
    yaz('politika.json', {'cekim': str(BUGUN), 'repo': hafta, 'koridor': gece, 'ppk': hucre, 'olay': sorted(olay), 'kart': kk})

def spk():
    """Sermaye Piyasası Kurulu haftalık bültenleri: onaylanan borçlanma aracı ihraç tavanları."""
    y = BUGUN.year; h = al(f'https://spk.gov.tr/spk-bultenleri/{y}-yili-spk-bultenleri').decode('utf8', 'ignore')
    B = []
    for u in dict.fromkeys(re.findall(rf'(?:https://spk\.gov\.tr)?/data/[0-9a-f]+/{y}-\d+\.pdf', h)): B.append(u if u.startswith('http') else 'https://spk.gov.tr' + u)
    B = sorted(B, key=lambda u: -int(re.search(r'-(\d+)\.pdf', u)[1]))[:16]; c = {'cekim': str(BUGUN), 'satir': [], 'bulten': []}
    TUR = r'(Yeşil/Sürdürülebilir/Sosyal Tahvil/Finansman Bonosu/Sermaye Benzeri Borçlanma Aracı|Tahvil/Finansman Bonosu|Yapılandırılmış Borçlanma Aracı|Kira Sertifikası|Varlığa Dayalı Menkul Kıymet|Varlık Teminatlı Menkul Kıymet|İpotek Teminatlı Menkul Kıymet|(?:Yeşil/)?Sürdürülebilir\S*|Sermaye Benzeri Borçlanma Aracı|Yeşil Tahvil\S*)'
    for u, x in zip(B, Havuz(6).map(pdf, B)):
        no = re.search(r'(\d{4}-\d+)\.pdf', u)[1].replace('-', '/'); g = re.search(r'BÜLTENİ\s*\S+\s+(\d\d/\d\d/\d{4})', x)
        t = '-'.join(reversed(g[1].split('/'))) if g else None; c['bulten'].append([no, t, u])
        m = re.search(r'\n\s*\d\. Borçlanma Araçları(.+?)(?=\n\s*[B-Z]\. |\n\s*\d\. (?!Borç)[A-ZÇĞİÖŞÜ])', x, re.S)
        if not m: continue
        b = re.sub(r'\s+', ' ', re.sub(r'_{20,}.*?İhraççı Türü Nominal\s+İhraç Tavanı Satış Türü', ' ', m[1], flags=re.S)); b = re.sub(r'İhraççı Türü Nominal İhraç Tavanı Satış Türü', ' ', b); b = re.sub(r'NOT : ?Aksi.*?cinsindendir\.', ' ', b)
        say = len(re.findall(r'\d{1,3}(?:\.\d{3}){2,}', b)); once = len(c['satir'])
        for q in re.finditer(r'([A-ZÇĞİÖŞÜ][^()]{3,110}?(?:AŞ|A\.Ş\.|T?AO|Bankası)) ' + TUR + r' ([\d.]{7,}) ?(ABD Doları|Avro)? ?((?:Tahsisli/)?Nitelikli Yatırımcı|Tahsisli|Yurt Dışı|Halka Arz\S*)', b):
            c['satir'].append([t, no, q[1].strip(), q[2], tr(q[3]) / 1e6, {'ABD Doları': 'USD', 'Avro': 'EUR'}.get(q[4], 'TL'), q[5]])
        if len(c['satir']) - once != say: print('SPK', no, 'okunan', len(c['satir']) - once, '/', say, b[:1500] if say else '')
    c['satir'].sort(key=lambda r: (r[0], r[4]), reverse=True)
    assert c['satir']; yaz('spk.json', c)

ANKET = {  # Piyasa Katılımcıları Anketi, uygun ortalamalar
    **{f'tufeAy{i}': f'TP.PKAUO.S01.{h}.U' for i, h in enumerate('ABC')}, 'tufeYS': 'TP.PKAUO.S01.D.U', 'tufeGYS': 'TP.PKAUO.S01.I.U', 'tufe12': 'TP.PKAUO.S01.E.U', 'tufe24': 'TP.PKAUO.S01.F.U', 'tufe60': 'TP.PKAUO.S01.G.U',
    'faiz1': 'TP.PKAUO.S04.C.U', 'faiz2': 'TP.PKAUO.S04.F.U', 'faiz3': 'TP.PKAUO.S04.G.U', 'faizGYS': 'TP.PKAUO.S04.I.U', 'faiz12': 'TP.PKAUO.S04.D.U', 'faiz24': 'TP.PKAUO.S04.E.U', 'usd12': 'TP.PKAUO.S05.C.U',
    'faiz1Sap': 'TP.BEK.S04.F.S', 'faiz1Min': 'TP.BEK.S04.F.K', 'faiz1Mak': 'TP.BEK.S04.F.B', 'faiz1Mod': 'TP.BEK.S04.F.D', 'faiz1Say': 'TP.BEK.S04.F.X', 'faiz2Sap': 'TP.BEK.S04.G.S', 'faiz12Sap': 'TP.BEK.S04.D.S', 'tufe12Sap': 'TP.BEK.S01.E.S'}
SEKTOR = {  # Mevduat bankaları, bin TL; faizler %
    'aktif': 'TP.PB.K40', 'kredi': 'TP.PB.K18', 'menkul': 'TP.PB.K15', 'zk': 'TP.PB.K23', 'mb': 'TP.PB.K07', 'mevduat': 'TP.PB.S01', 'repo': 'TP.PB.S04', 'alinan': 'TP.PB.S07', 'ihrac': 'TP.PB.S20', 'sermayeBenzeri': 'TP.PB.S121', 'ozkaynak': 'TP.PB.S28',
    'mevTL': 'TP.KM.G01', 'mevTLvadesiz': 'TP.KM.G02', 'mevTL1': 'TP.KM.G15', 'mevTL3': 'TP.KM.G22', 'mevTL6': 'TP.KM.G29', 'mevTL12': 'TP.KM.G36', 'mevYP': 'TP.KM.G49', 'mevYPvadesiz': 'TP.KM.G50', 'mevYP1': 'TP.KM.G53', 'mevYP3': 'TP.KM.G54', 'mevYP6': 'TP.KM.G55', 'mevYP12': 'TP.KM.G56', 'mevAltin': 'TP.KM.G46',
    'kKonut': 'TP.KM.B11', 'kTasit': 'TP.KM.B12', 'kIhtiyac': 'TP.KM.B13', 'kKart': 'TP.KM.B14', 'fTuketici': 'TP.BKR.TRY.KTFTUK', 'fTicari': 'TP.BKR.TRY.KTF18', 'fMev': 'TP.MT210AGS.TRY.MT06', 'fMev1': 'TP.MT210AGS.TRY.MT01', 'fMev3': 'TP.MT210AGS.TRY.MT02', 'fMev6': 'TP.MT210AGS.TRY.MT03', 'fMev12': 'TP.MT210AGS.TRY.MT04'}

# Bankacılık sektörü (tüm bankalar, yurt içi şubeler) TL ve döviz ayrımı, bin TL → milyar TL; haftalık. Her kalem alt serilerin toplamıdır.
BANKA = {'krediTL': (24, 33, 36), 'krediYP': (28, 34, 37), 'menkulTL': (46, 49), 'menkulYP': (47, 50), 'mevTL': (3, 14, 17, 20), 'mevYP': (6, 15, 18, 21), 'mevTLgercek': (4,), 'mevTLtuzel': (5,)}
YPCINS = {'usd': (4, 9, 17), 'eur': (5, 10, 18), 'maden': (7, 12, 20), 'diger': (6, 11, 19)}  # milyon ABD doları

def banka_dengesi():
    def al_(on, S, bas):
        k = sorted({i for l in S.values() for i in l}); D = {}
        for i in range(0, len(k), 8): D |= evds([f'{on}.{j}' for j in k[i:i + 8]], bas, 3)
        M = {j: dict(D[f'{on}.{j}']) for j in k}; gun = sorted(set.intersection(*[set(m) for m in M.values()]))
        return gun, {a: [round(sum(M[j][g] for j in l), 4) for g in gun] for a, l in S.items()}
    g, v = al_('TP.HPBITABLO2', BANKA, dt.date(2022, 1, 1)); g2, c = al_('TP.HPBITABLO4', YPCINS, BUGUN - dt.timedelta(60))
    assert len(g) > 100 and g2, 'banka dengesi eksik'
    return {'gun': g, **{a: [round(x / 1e6, 1) for x in l] for a, l in v.items()}, 'cinsGun': g2[-1], 'cins': {a: round(l[-1], 1) for a, l in c.items()}}

def beklenti():
    def topla(S, bas):
        k = list(S.values()); D = {}
        for i in range(0, len(k), 8): D |= evds(k[i:i + 8], bas, 5)
        return {a: {'kod': c, 'v': D[c]} for a, c in S.items()}
    dag = evds([f'TP.BEKODTUFEYENI.BT{i}' for i in range(1, 61)][:30], BUGUN - dt.timedelta(120), 5) | evds([f'TP.BEKODTUFEYENI.BT{i}' for i in range(31, 61)], BUGUN - dt.timedelta(120), 5)
    ay = max(v[-1][0] for v in dag.values() if v); D = lambda i: next((x for t, x in dag[f'TP.BEKODTUFEYENI.BT{i}'] if t == ay), 0)
    # BT2: 0-2,99; BT3: 3-3,99 … BT59: 59-59,99; BT60: 60 ve üzeri
    b = {'cekim': str(BUGUN), 'anket': topla(ANKET, dt.date(2017, 1, 1)), 'sektor': topla(SEKTOR, BUGUN - dt.timedelta(400)), 'dagilim': {'ay': ay, 'katilimci': D(1), 'v': [[0 if i == 2 else i, D(i)] for i in range(2, 61) if D(i)]}}
    b['banka'] = banka_dengesi()
    try: b['rapor'] = enflasyon_raporu()
    except Exception as e: print('UYARI Enflasyon Raporu', type(e).__name__, str(e)[:200]); b['rapor'] = json.loads((KOK / 'beklenti.json').read_text())['rapor']
    assert abs(sum(x for _, x in b['dagilim']['v']) - 100) < 2 and len(b['anket']['faiz12']['v']) > 100 and b['sektor']['mevTL']['v'], 'anket eksik'
    yaz('beklenti.json', b)

def enflasyon_raporu():
    """Son Enflasyon Raporu'ndaki yıl sonu tahminleri. Metin tutmazsa eski değer korunur."""
    k = 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Yayinlar/Raporlar/Enflasyon+Raporu/'
    for y in (BUGUN.year, BUGUN.year - 1):
        s = al(k + str(y)).decode('utf8', 'ignore'); l = re.findall(r'href="([^"]*Enflasyon\+Raporu\+\d{4}[^"]*)"[^>]*>(Enflasyon Raporu \d{4} - (I{1,3}|IV) \((\d+ \S+ \d{4})\))', s)
        if l: break
    u, ad, _, g = max(l, key=lambda x: ['I', 'II', 'III', 'IV'].index(x[2])); s = al('https://www.tcmb.gov.tr' + u).decode('utf8', 'ignore')
    f = 'https://www.tcmb.gov.tr' + html.unescape(re.search(r'href="([^"]*_tam\.pdf[^"]*)"', s)[1]).split('&CACHEID')[0]
    t = re.sub(r'\s+', ' ', ' '.join(x.extract_text() for x in pypdf.PdfReader(io.BytesIO(al(f, sure=120))).pages[:12]))
    m = re.search(r'Enflasyonun, \d{4} yıl sonunda yüzde .{0,400}?orta vadede', t); v = dict(re.findall(r'(20\d\d) yıl(?: sonunda|ında)(?: ise)? yüzde (\d+(?:,\d+)?)', m[0]))
    assert len(v) >= 2, 'Enflasyon Raporu tahmini okunamadı'
    d, a, yy = g.split(); return {'ad': ad.split(' (')[0], 'tarih': f'{yy}-{AYLAR.index(a) + 1:02d}-{int(d):02d}', 'url': f, 'tahmin': {y: float(x.replace(',', '.')) for y, x in v.items()}}

BASIN = 'https://www.tcmb.gov.tr/wps/wcm/connect/TR/TCMB+TR/Main+Menu/Duyurular/Basin/'
AYLAR = 'Ocak Şubat Mart Nisan Mayıs Haziran Temmuz Ağustos Eylül Ekim Kasım Aralık'.split()
def duz(s): return re.sub(r'\s+', ' ', html.unescape(re.sub(r'<(script|style).*?</\1>|<[^>]+>', ' ', s, flags=re.S))).strip()

def haber():
    """TCMB ve Hazine basın duyuruları; PPK karar metinleri tam olarak saklanır."""
    eski = json.loads((KOK / 'haber.json').read_text()) if (KOK / 'haber.json').exists() else {'ppk': []}
    liste = []
    for y in range(2023, BUGUN.year + 1):
        s = al(BASIN + str(y)).decode('utf8', 'ignore')
        for u, t, g in re.findall(r'href="([^"]*/DUY\d{4}-\d+)" class="type-link" title="([^"]*)".*?class="collection-tag">(\d\d/\d\d/\d{4})<', s, re.S):
            liste.append(['-'.join(reversed(g.split('/'))), 'TCMB', re.sub(r'\s*\(\d{4}-\d+\)$', '', html.unescape(t)).replace(' İlişkin Basın Duyurusu', ' ilişkin duyuru'), 'https://www.tcmb.gov.tr' + u if u[0] == '/' else u])
    var_ = {p['url']: p for p in eski['ppk']}
    karar = [x for x in liste if x[2].startswith('Faiz Oranlarına') and x[0] >= '2023-06']
    ozet = [x for x in liste if 'Toplantı Özeti' in x[2]]
    def oku(x):
        if x[3] in var_: return var_[x[3]]
        t = duz(al(x[3]).decode('utf8', 'ignore')); m = re.search(r'Para Politikası Kurulu \((?:Kurul|PPK)\)(.*?)(?:Para Politikası Kurulu Toplantı Özeti|PPK Toplantı Özeti|Toplantı Özeti) (?:beş|5) iş günü', t)
        if not m: print('PPK metni okunamadı', x[0], t[2000:2300]); return None
        return {'tarih': x[0], 'url': x[3], 'metin': 'Para Politikası Kurulu (Kurul)' + m[1].rstrip()}
    P = sorted((p for p in Havuz(5).map(oku, karar) if p), key=lambda p: p['tarih'])
    hmb = json.loads(al('https://www.hmb.gov.tr/portal/v2//posts?categories=35&per_page=40')); H = [[h['date'][:10], 'Hazine', html.unescape(re.sub('<[^>]+>', '', h['title']['rendered'])).replace(' İlişkin Basın Duyurusu', ' ilişkin duyuru').replace(' Tarihinde Gerçekleştirilen', '').replace(' Tarihinde Gerçekleştirilecek', ' yapılacak'), 'https://www.hmb.gov.tr/duyuru/' + h['slug']] for h in hmb]
    B = [[b[1], 'SPK', f'SPK Bülteni {b[0]}', b[2]] for b in json.loads((KOK / 'spk.json').read_text())['bulten'][:8]]
    son = str(BUGUN - dt.timedelta(200)); akis = sorted([x for x in liste + H + B if x[0] and x[0] >= son and not re.search('Yarışma|Banknot|Genel Kurul|Suriye|Hong Kong|İSEDAK|İklim|Sertifika Değ|Ekonomi Forumu|Türk Devletleri', x[2])], reverse=True)
    assert len(P) >= 25 and len(akis) > 20, f'{len(P)} karar, {len(akis)} duyuru'
    yaz('haber.json', {'cekim': str(BUGUN), 'ppk': P, 'ozet': ozet[:1] and max(ozet), 'akis': akis})

def dis():
    """Fed ve ECB para politikası duyuruları (RSS). Fed içeriği kamu malıdır; ECB kaynak gösterilerek serbest bırakır. Türk basınının koşulları izinsiz kullanıma kapalı olduğu için haber sitesi eklenmez."""
    from email.utils import parsedate_to_datetime
    # ECB basın akışı her konuyu içerir; yalnız faiz, enflasyon, ücret, likidite ve projeksiyon başlıkları kalır
    ilgili = lambda q: q[1] != 'ECB' or re.search(r'monetary policy (?!strategy for bank)|interest rate|inflation|wage|projection|asset purchase|liquidity|refinancing|consumer expectations', q[2], re.I)
    r = []
    for kurum, u, sart in (('Fed', 'https://www.federalreserve.gov/feeds/press_monetary.xml', '/monetary'), ('ECB', 'https://www.ecb.europa.eu/rss/press.html', '/press/pr/')):
        x = al(u).decode('utf8', 'ignore')
        for i in re.findall(r'<item\b.*?</item>', x, re.S):
            f = lambda a: (lambda m: duz(re.sub(r'<!\[CDATA\[|\]\]>', '', html.unescape(m[1]))) if m else '')(re.search(rf'<{a}[^>]*>(.*?)</{a}>', i, re.S))
            t, l, g = f('title'), f('link'), f('pubDate') or f('dc:date')
            if not (t and g and sart in l and re.match(r'https://www\.(federalreserve\.gov|ecb\.europa\.eu)/', l)): continue
            g = str(parsedate_to_datetime(g).date()) if ',' in g else g[:10]; r.append([g, kurum, t, l])
        assert any(q[1] == kurum for q in r), kurum + ' akışı boş'
    eski = json.loads((KOK / 'dis.json').read_text())['akis'] if (KOK / 'dis.json').exists() else []
    son = str(BUGUN - dt.timedelta(200)); yaz('dis.json', {'cekim': str(BUGUN), 'akis': sorted({q[3]: q for q in eski + r if q[0] >= son and ilgili(q)}.values(), reverse=True)})

KILIT = threading.Lock()
def durum(ad, oldu=True):
    """Her kaynağın son deneme ve son başarı günü; site eski veriyi ziyaretçiye bununla bildirir."""
    with KILIT:
        f = KOK / 'durum.json'; d = json.loads(f.read_text()) if f.exists() else {}
        d[ad] = {'deneme': str(BUGUN), 'basari': str(BUGUN) if oldu else d.get(ad, {}).get('basari')}
        f.write_text(json.dumps(d, indent=1, sort_keys=True) + '\n')

if __name__ == '__main__':
    isler = [istatistik, fiyatlar, ihaleler, hazine, eurobond, politika, spk, beklenti, haber, dis]
    if sys.argv[1:]: isler = [i for i in isler if i.__name__ in sys.argv[1:]]
    def dene(i):
        try: i(); durum(i.__name__); return True
        except Exception as e: durum(i.__name__, False); print('HATA', i.__name__, type(e).__name__, str(e)[:300]); return False
    with Havuz(3) as h: sonuc = list(h.map(dene, isler))
    sys.exit(0 if all(sonuc) else 1)
