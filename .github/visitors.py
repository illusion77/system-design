"""Writes docs/assets/visitors.js: visits per page, and per state or country for the map.

Runs in the workflow before every deployment. GoatCounter keeps no addresses, only the
country and the state of a visit. If GoatCounter cannot be reached, the numbers that are
online now are kept. places.json holds the positions on the map (from Natural Earth,
public domain).
"""
import datetime
import json
import os
import re
import time
import unicodedata
import urllib.request

API = 'https://illusion77.goatcounter.com/api/v0/stats/'
LIVE = 'https://illusion77.github.io/system-design/assets/visitors.js'
OUT = 'docs/assets/visitors.js'
PLACES = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'places.json')
START = '2026-12-20T00:00:00Z'  # before the site was published
KINDS = r'\b(province|state|region|oblast|krai|republic|prefecture|county|autonomous|municipality|district|city|of|the|shi|sheng)\b'


def key(name):
    """'Île-de-France' and 'ile de france' are the same place, and so are 'Hubei Sheng' and 'Hubei'"""
    s = unicodedata.normalize('NFKD', name.replace('\u2019', ' ')).encode('ascii', 'ignore').decode().lower()
    s = re.sub(r'[^a-z0-9]+', ' ', s).strip()
    return re.sub(r' +', ' ', re.sub(KINDS, ' ', s)).strip() or s


def get(url, token=None):
    head = {'User-Agent': 'visitors.py', 'Content-Type': 'application/json'}
    if token:
        head['Authorization'] = 'Bearer ' + token
    with urllib.request.urlopen(urllib.request.Request(url, headers=head), timeout=30) as r:
        return r.read().decode()


def collect(token, places, fetch=get, pause=.3):
    # Two days ahead: places are stored by UTC day, but the end is read in the time zone of the account
    end = (datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(days=2)).strftime('%Y-%m-%dT00:00:00Z')
    query = f'?start={START}&end={end}&limit=100'

    def stats(path):
        rows, offset = [], 0
        while True:
            page = json.loads(fetch(f'{API}{path}{query}&offset={offset}', token))
            time.sleep(pause)
            rows += page['stats'] or []
            if not page.get('more') or not page['stats']:
                return rows
            offset += len(page['stats'])

    countries, points = [], []
    for c in stats('locations'):
        code, name, n = c.get('id') or '', c['name'], c['count']
        if len(code) != 2 or not n:
            continue
        countries.append([code, name, n])
        known = places.get(code, {})
        rest = n
        for r in stats('locations/' + code):
            at = known.get(key(r['name'])) if r['name'] else None
            if at and r['count']:
                points.append([r['name'] + ', ' + name, r['count']] + at)
                rest -= r['count']
        if rest > 0 and '*' in known:  # only the country is known
            points.append([name, rest] + known['*'])
    hits = json.loads(fetch(f'{API}hits{query}&daily=true', token))
    pages = {h['path']: h['count'] for h in hits['hits'] or [] if (h['path'] + '/').startswith('/system-design/') and h['count']}
    countries.sort(key=lambda r: (-r[2], r[1]))
    points.sort(key=lambda r: (-r[1], r[0]))
    return {'total': sum(pages.values()), 'countries': countries, 'points': points, 'pages': pages}


def main():
    token = os.environ.get('GOATCOUNTER_TOKEN', '')
    try:
        if not token:
            raise RuntimeError('GOATCOUNTER_TOKEN is not set')
        with open(PLACES, encoding='utf-8') as f:
            data = collect(token, json.load(f))
        text = 'window.VISITORS=' + json.dumps(data, ensure_ascii=False, separators=(',', ':')) + ';\n'
        print(data['total'], 'visits,', len(data['countries']), 'countries,', len(data['points']), 'places,', len(data['pages']), 'pages')
    except Exception as e:
        print('No new numbers:', e)
        try:
            text = get(LIVE)
            if not text.startswith('window.VISITORS='):
                return
            print('Kept the numbers that are online')
        except Exception as e:
            return print('Nothing online yet:', e)
    with open(OUT, 'w', encoding='utf-8') as f:
        f.write(text)


if __name__ == '__main__':
    main()
