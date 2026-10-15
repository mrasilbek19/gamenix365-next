import React from 'react';
import { Button, Stack, Typography } from '@mui/material';
import Link from 'next/link';
import { useTranslation } from 'next-i18next';

const Inquiry = () => {
	const { t } = useTranslation('common');
	return (
		<Stack className="support-contact" spacing={2}>
			<Typography variant="h6">{t('Contact and account help')}</Typography>
			<Typography>
				{t(
					'Open the product detail page and use the phone number listed in the seller information. Keep the product name and order reference ready.',
				)}
			</Typography>
			<Typography>
				{t(
					'This page does not submit support requests. You can browse help topics or use the existing account and order pages below.',
				)}
			</Typography>
			<Stack direction="row" flexWrap="wrap" gap={1}>
				<Button component={Link} href="/product">
					{t('Browse products')}
				</Button>
				<Button component={Link} href="/orders">
					{t('My Orders')}
				</Button>
				<Button component={Link} href="/mypage">
					{t('My account')}
				</Button>
				<Button component={Link} href="/cs?tab=faq">
					{t('Browse help topics')}
				</Button>
			</Stack>
		</Stack>
	);
};

export default Inquiry;
