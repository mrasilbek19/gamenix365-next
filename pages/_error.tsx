import NextError, { ErrorProps } from 'next/error';
import { NextPage, NextPageContext } from 'next';
import { Button, Stack, Typography } from '@mui/material';
import { useTranslation } from 'next-i18next';
import Link from 'next/link';
import withLayoutBasic from '../libs/components/layout/LayoutBasic';

function ErrorPage({ statusCode }: ErrorProps) {
	const { t } = useTranslation('common');
	return (
		<Stack spacing={2} alignItems="center" sx={{ p: 6 }}>
			<Typography variant="h3">
				{statusCode} — {t('Something went wrong')}
			</Typography>
			<Typography>{t('Please try again or return to the homepage.')}</Typography>
			<Button component={Link} href="/">
				{t('Return home')}
			</Button>
		</Stack>
	);
}
const LocalizedError: NextPage<ErrorProps> = withLayoutBasic(ErrorPage);
LocalizedError.getInitialProps = (context: NextPageContext) => NextError.getInitialProps(context);
export default LocalizedError;
