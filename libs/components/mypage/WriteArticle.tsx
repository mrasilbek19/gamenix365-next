import { useTranslation } from 'next-i18next';
import React from 'react';
import { NextPage } from 'next';
import useDeviceDetect from '../../hooks/useDeviceDetect';
import { Stack, Typography } from '@mui/material';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
const TuiEditor = dynamic(() => import('../community/Teditor'), { ssr: false });

const WriteArticle: NextPage = () => {
	const { t } = useTranslation('common');
	const device = useDeviceDetect();
	const router = useRouter();

	return (
		<div id="write-article-page">
			<Stack className="main-title-box">
				<Stack className="right-box">
					<Typography className="main-title">
						{router.query.articleId ? t("Edit your article") : t("Write an Article")}
					</Typography>
					<Typography className="sub-title">{t("Feel free to write your ideas!")}</Typography>
				</Stack>
			</Stack>
			<TuiEditor key={typeof router.query.articleId === 'string' ? router.query.articleId : 'new'} />
		</div>
	);
};

export default WriteArticle;
