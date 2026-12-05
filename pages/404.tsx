import { Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import Link from 'next/link';
import withLayoutBasic from '../libs/components/layout/LayoutBasic';

function NotFound() {
	const { t } = useTranslation('common');
	return (
		<Stack spacing={2} alignItems="center" sx={{ p: 6 }}>
			<Typography variant="h3">404 — {t('Page not found')}</Typography>
			<Typography>{t('The page you requested could not be found.')}</Typography>
			<Button component={Link} href="/">
				{t('Return home')}
			</Button>
		</Stack>
	);
}
export default withLayoutBasic(NotFound);
