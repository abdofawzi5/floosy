import os, sys, unittest

sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), '..'))
from parse import parse  # noqa: E402


def p(text):
    return parse({'s': 'BANK', 't': 1767261600, 'x': text})


def sms(amt='1250.00', merchant='FawryPF*Made Up Shop 2'):
    return ('Your Credit Card ending with *** 1234 has been used for EGP %s on 21/12/2026 at %s. '
            'Your available limit is EGP 50000.00') % (amt, merchant)


class HsbcCardUsed(unittest.TestCase):
    def test_kind(self):
        self.assertEqual(p(sms())['kind'], 'charge')

    def test_card_last4(self):
        self.assertEqual(p(sms())['card'], '1234')

    def test_currency(self):
        self.assertEqual(p(sms())['cur'], 'EGP')

    def test_amount(self):
        self.assertEqual(p(sms())['amt'], 1250.0)

    def test_merchant_with_star_and_digits(self):
        self.assertEqual(p(sms())['merchant'], 'FawryPF*Made Up Shop 2')

    def test_comma_amount(self):
        self.assertEqual(p(sms(amt='1,250.00'))['amt'], 1250.0)

    def test_trailing_period_stripped(self):
        # 'CHILL OUT CAFE. Your available limit': the sentence period is not part of the merchant
        self.assertEqual(p(sms(merchant='CHILL OUT CAFE'))['merchant'], 'CHILL OUT CAFE')

    def test_promo_returns_none(self):
        text = 'Shop now and pay in up to 12 installments at Made Up Shop with your HSBC credit card'
        self.assertIsNone(p(text))


if __name__ == '__main__':
    unittest.main()
