#!/usr/bin/env python3
"""Read-only live inventory; signals for editorial review, never AdSense clearance."""
import argparse
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from html.parser import HTMLParser
import json
from pathlib import Path
import re
import ssl
import urllib.error
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET

ROOT = Path(__file__).resolve().parents[1]
ORIGIN = 'https://aninextup.com'


class Page(HTMLParser):
    def __init__(self):
        super().__init__()
        self.links, self.images, self.embeds, self.heroes = [], [], [], []
        self.source_links = []
        self.prose, self.depth, self.text, self.title = 0, 0, [], []
        self.in_title = False

    def handle_starttag(self, tag, attrs):
        a = dict(attrs)
        if tag == 'title':
            self.in_title = True
        if tag == 'div':
            self.depth += 1
            if 'prose' in a.get('class', '').split():
                self.prose = self.depth
        if tag == 'a' and a.get('href'):
            self.links.append(a['href'])
            if self.prose:
                self.source_links.append(a['href'])
        if tag == 'img':
            self.images.append(a.get('src', ''))
            if 'article-original-cover' in a.get('class', '').split():
                self.heroes.append(a)
        if tag in {'iframe', 'video', 'audio', 'object', 'embed'}:
            self.embeds.append(tag)

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag == 'div':
            if self.prose == self.depth:
                self.prose = 0
            self.depth -= 1

    def handle_data(self, data):
        if self.prose:
            self.text.append(data)
        if self.in_title:
            self.title.append(data)


def fetch(url, timeout=25, attempts=2):
    for attempt in range(attempts):
        try:
            request = urllib.request.Request(url, headers={'User-Agent': 'AniNextUpReadOnlyReview/1.0'})
            with urllib.request.urlopen(request, timeout=timeout) as response:
                body = response.read()
                return {'status': response.status, 'final_url': response.url,
                        'content_type': response.headers.get('Content-Type', ''),
                        'bytes': len(body), 'sha256': sha256(body).hexdigest()}, body
        except urllib.error.HTTPError as error:
            result = {'status': error.code, 'final_url': error.url}
        except (OSError, ssl.SSLError) as error:
            result = {'status': None, 'error': str(error)[:200]}
    return result, b''


def run(date, output, external=False):
    paths = [urllib.parse.urlsplit(x.text).path for x in ET.parse(ROOT / 'sitemap.xml').findall('.//{*}loc')]
    paths += ['/404', '/about', '/contact', '/privacy', '/terms', '/editorial-policy']
    paths = sorted(set(paths))
    records, covers, sources, shingles, titles = [], set(), set(), {}, {}

    def inspect(path):
        result, body = fetch(ORIGIN + path)
        source = body.decode('utf-8', errors='replace')
        parser = Page()
        parser.feed(source)
        result.update(path=path, title=''.join(parser.title), ad_tag='adsbygoogle.js' in source,
                      embeds=parser.embeds, external_images=[u for u in parser.images if u.startswith(('http:', 'https:', '//')) and not u.startswith(ORIGIN + '/')])
        if path.startswith('/articles/'):
            tokens = re.findall(r'[a-z0-9]+', ' '.join(parser.text).lower())
            result.update(prose_words=len(tokens), hero_count=len(parser.heroes))
            if parser.heroes:
                hero = parser.heroes[0]
                result['cover'] = urllib.parse.urljoin(ORIGIN + path, hero['src'])
                result['responsive_candidates'] = [urllib.parse.urljoin(ORIGIN + path, item.strip().split()[0]) for item in hero.get('srcset', '').split(',') if item.strip()]
            result['flagged_file_links'] = [u for u in parser.links if re.search(r'^(?:magnet:)|(?:mediafire\.com|mega\.nz|\.torrent(?:[?#]|$)|\.(?:mkv|mp4|zip|rar)(?:[?#]|$))', u, re.I)]
            return result, parser, set(zip(*(tokens[i:] for i in range(5))))
        return result, parser, set()

    print(f'Checking {len(paths)} public pages', flush=True)
    with ThreadPoolExecutor(max_workers=8) as pool:
        for result, parser, words in pool.map(inspect, paths):
            records.append(result)
            if words:
                shingles[result['path']] = words
            titles.setdefault(result['title'], []).append(result['path'])
            if result.get('cover'):
                covers.add(result['cover'])
                covers.update(result['responsive_candidates'])
            sources.update(u for u in parser.source_links if u.startswith('https:') and urllib.parse.urlsplit(u).hostname != 'aninextup.com')
        print(f'Checking {len(covers)} cover resources', flush=True)
        image_results = list(pool.map(lambda url: {**fetch(url)[0], 'url': url}, sorted(covers)))

    blocked = ['/scripts/auto_publish_news.py', '/editorial/cover-provenance.json',
               '/editorial/ava-review-20261104.json', '/editorial/seo-opportunities.json',
               '/audits/editorial-review-progress-2026-12-19-final.json']
    # Sample real archived files at different depths, including third-party art.
    archive = sorted((ROOT / 'assets/images').rglob('*'))
    for folder in ('external', 'news', 'generated', 'covers'):
        sample = next((p for p in archive if p.is_file() and folder in p.parts), None)
        if sample:
            blocked.append('/' + sample.relative_to(ROOT).as_posix())
    blocked_results = [{**fetch(ORIGIN + path)[0], 'path': path} for path in blocked]
    duplicate_candidates = []
    names = sorted(shingles)
    for i, a in enumerate(names):
        for b in names[i + 1:]:
            sa, sb = shingles[a], shingles[b]
            similarity = len(sa & sb) / len(sa | sb)
            if similarity >= .20:
                duplicate_candidates.append({'a': a, 'b': b, 'five_word_jaccard': round(similarity, 3)})
    external_results = []
    if external:
        print(f'Checking {len(sources)} editorial source links (share widgets excluded)', flush=True)
        with ThreadPoolExecutor(max_workers=8) as pool:
            external_results = list(pool.map(lambda u: {**fetch(u, timeout=10, attempts=1)[0], 'url': u}, sorted(sources)))
    articles = [r for r in records if r['path'].startswith('/articles/')]
    findings = [r['path'] for r in records if r['status'] != (404 if r['path'] == '/404' else 200)]
    findings += [r['path'] for r in articles if r.get('hero_count') != 1 or r['embeds'] or r['external_images'] or r['flagged_file_links']]
    findings += [r['url'] for r in image_results if r['status'] != 200 or not r.get('content_type', '').startswith('image/')]
    findings += [r['path'] for r in blocked_results if r['status'] != 404]
    findings += [r['path'] for r in records if r['path'] in {'/404', '/about', '/contact', '/privacy', '/terms', '/editorial-policy'} and r['ad_tag']]
    report = {'review_date': date, 'scope': 'Fresh live HTTP/HTML/resource inventory; no ad clicks or JavaScript impressions generated by crawler.',
              'summary': {'pages': len(records), 'articles': len(articles), 'cover_resources': len(image_results),
                          'findings': len(findings), 'near_duplicate_candidates': len(duplicate_candidates)},
              'findings': findings, 'pages': records, 'cover_resources': image_results,
              'excluded_route_checks': blocked_results, 'near_duplicate_candidates': duplicate_candidates,
              'duplicate_titles': {k: v for k, v in titles.items() if k and len(v) > 1},
              'external_resources': external_results,
              'limitations': ['No automatic test establishes original value, legal ownership or AdSense approval.',
                             'Similarity screening compares prose within this site, not against the whole web.',
                             'Blocked external resources and transport errors remain unverified, not confirmed broken.',
                             'Existing scoped article fact checks retain their actual review dates; this inventory is not a new factual review of every claim.',
                             'Cover hashes identify files, not licenses. Account notices, CMP publication and traffic quality require account-side verification.']}
    output.parent.mkdir(parents=True, exist_ok=True)
    output.write_text(json.dumps(report, ensure_ascii=False, indent=2) + '\n')
    print(json.dumps(report['summary']))
    return bool(findings)


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--date', required=True)
    parser.add_argument('--output', type=Path, required=True)
    parser.add_argument('--external', action='store_true')
    args = parser.parse_args()
    raise SystemExit(run(args.date, args.output, args.external))
