import os, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from parse import parse  # noqa: E402

BASE = 'Your credit card #0000 was charged for EGP 1,200.00 at Made Up Shop on 01/01/26'
FEE = BASE + ' 10:00. The installment admin fees is EGP 45.50'


def p(text):
    return parse({'s': 'BANK', 't': 1767261600, 'x': text})


class FeeParse(unittest.TestCase):
    def test_fee_read(self):
        self.assertEqual(p(FEE)['fee_egp'], 45.5)

    def test_fee_not_added_to_amount(self):
        # same charge with and without fee text: amount identical, fee only informational
        a, b = p(FEE), p(BASE + ' 10:00.')
        self.assertEqual(a['amt'], 1200.0)
        self.assertEqual(a['amt'], b['amt'])
        self.assertEqual((a['kind'], a['merchant'], a['card']), (b['kind'], b['merchant'], b['card']))

    def test_no_fee(self):
        self.assertIsNone(p(BASE + ' 10:00.')['fee_egp'])

    def test_other_kind_no_fee(self):
        r = p('Your card#0000 from Made Up Shop with EGP 10.00 was refunded')
        self.assertEqual(r['kind'], 'refund')
        self.assertIsNone(r['fee_egp'])

    def test_unmatched(self):
        self.assertIsNone(p('hello'))


if __name__ == '__main__':
    unittest.main()
