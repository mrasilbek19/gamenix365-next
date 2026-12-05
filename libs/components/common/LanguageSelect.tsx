import { MenuItem, TextField } from '@mui/material';
import { useTranslation } from 'next-i18next';
import { useRouter } from 'next/router';
import { changeLanguage, isLanguage, languages } from '../../i18n';

export default function LanguageSelect() {
	const { t } = useTranslation('common');
	const router = useRouter();
	return (
		<TextField
			select
			size="small"
			label={t('Change language')}
			value={router.locale ?? 'en'}
			sx={{
				minWidth: 130,
				mx: 2,
				'& .MuiInputBase-root, & .MuiInputLabel-root, & .MuiSelect-icon': { color: 'inherit' },
			}}
			onChange={(event) => {
				if (isLanguage(event.target.value)) void changeLanguage(router, event.target.value);
			}}
		>
			{languages.map((language) => (
				<MenuItem key={language} value={language}>
					{t(language === 'kr' ? 'Korean' : language === 'ru' ? 'Russian' : 'English')}
				</MenuItem>
			))}
		</TextField>
	);
}
