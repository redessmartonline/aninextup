"""Keep error/utility pages free of ad tags and migrations repeatable."""
import importlib.util
from pathlib import Path
import unittest
import tempfile
ROOT = Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location('cmp', ROOT / 'scripts/prepare_google_cmp.py')
cmp = importlib.util.module_from_spec(spec)
spec.loader.exec_module(cmp)

class PolicyPreparationTests(unittest.TestCase):
    def test_utility_pages_never_load_ads(self):
        source = '<html><head>' + cmp.AD_TAG + '</head><body><footer></footer></body></html>'
        result = cmp.migrate(source, allow_ads=False)
        self.assertNotIn('adsbygoogle.js', result)
        self.assertIn("analytics_storage:'denied'", result)
        self.assertIn('data-analytics-settings', result)
        self.assertNotIn('data-advertising-settings', result)

    def test_editorial_consent_migration_is_repeatable(self):
        source = '<html><head></head><body><footer></footer></body></html>'
        once = cmp.migrate(source)
        twice = cmp.migrate(once)
        self.assertEqual(twice.count('adsbygoogle.js'), 1)
        self.assertEqual(twice.count('data-advertising-settings'), 1)
        self.assertEqual(twice.count('data-analytics-consent'), 1)
        self.assertEqual(twice.count('/assets/advertising-consent.js'), 1)

    def test_termsfeed_attribution_is_removed_with_legacy_loader(self):
        source = '<head></head><body><noscript>Free tool by <a>TermsFeed Generator</a></noscript><footer></footer></body>'
        self.assertNotIn('TermsFeed', cmp.migrate(source))

    def test_retired_character_gallery_keeps_cast_without_placeholders(self):
        spec = importlib.util.spec_from_file_location('media', ROOT / 'scripts/prepare_public_media.py')
        media = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(media)
        with tempfile.TemporaryDirectory() as directory:
            page = Path(directory) / 'guide.html'
            page.write_text('<section class="character-gallery"><figure><img src="/assets/images/cast.webp"><figcaption><strong>Character</strong><span>Actor</span></figcaption></figure></section>')
            media.prepare(page)
            result = page.read_text()
            self.assertIn('<td>Character</td><td>Actor</td>', result)
            self.assertNotIn('<img', result)
            self.assertNotIn('fallback.svg', result)

    def test_generated_cover_is_not_described_as_official_still(self):
        spec = importlib.util.spec_from_file_location('media_labels', ROOT / 'scripts/prepare_public_media.py')
        media = importlib.util.module_from_spec(spec)
        spec.loader.exec_module(media)
        with tempfile.TemporaryDirectory() as directory:
            page = Path(directory) / 'guide.html'
            page.write_text('<p>The image above is a still from the official PV, not a mislabeled key visual.</p>')
            media.prepare(page)
            self.assertIn('original editorial illustration', page.read_text())
            self.assertNotIn('image above is a still', page.read_text())

if __name__ == '__main__': unittest.main()
