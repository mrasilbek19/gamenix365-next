import { useTranslation } from 'next-i18next';
import React from 'react';
import { Stack, Typography, Box } from '@mui/material';
import useDeviceDetect from '../../hooks/useDeviceDetect';

const Article = () => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();

	if (device === 'mobile') {
		return <div>{t("PRODUCT CARD")}</div>;
	} else {
		return (
			<Stack className="card-config">
				<Stack className="top">
					<img src="/img/apartmentMain.png" alt="" />
					<Box component={'div'} className={'date'}>
						<Typography>{t("July 28")}</Typography>
					</Box>
				</Stack>
				<Stack className="bottom">
					<Stack className="name-address">
						<Stack className="name">
							<Typography>{t("Equestrian Family Home")}</Typography>
						</Stack>
						<Stack className="address">
							<Typography>{t("Shillymdong, Kwanak-ku, Seoul")}{' '}</Typography>
						</Stack>
					</Stack>
				</Stack>
			</Stack>
		);
	}
};

export default Article;
