from pathlib import Path
import sys
import unittest
sys.path.insert(0, str(Path(__file__).resolve().parents[1] / "scripts"))
from collect import group, safe_label


class ImportTests(unittest.TestCase):
    def test_conflicting_ids_and_matches(self):
        lot = ('ID', '2025-01-20', 'BC', '', 'Telescope', '25', '123')
        other = (*lot[:-1], '95')
        data, count = group([[(2, lot)], [(3, lot), (4, other)]])
        self.assertEqual(count, 1)
        self.assertEqual(len(data['2025']), 2)
        self.assertEqual(data['2025'][0][7], [[0, 2], [1, 3]])
        self.assertTrue(all(r[8] for r in data['2025']))

    def test_contact_like_text(self):
        self.assertEqual(safe_label('A  small  boat'), 'A small boat')
        self.assertEqual(safe_label('Mail xyz@example.com'), 'Text withheld')
        self.assertEqual(safe_label('Call (555) 555-0100'), 'Text withheld')
