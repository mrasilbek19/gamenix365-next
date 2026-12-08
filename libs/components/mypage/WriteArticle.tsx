import { useTranslation } from 'next-i18next';
import React from 'react';
import { NextPage } from 'next';
import { Typography } from '@mui/material';
import { useRouter } from 'next/router';
import dynamic from 'next/dynamic';
const TuiEditor = dynamic(() => import('../community/Teditor'), { ssr: false });

const WriteArticle: NextPage = () => {
	const { t } = useTranslation('common');
	const router = useRouter();

	return (
		<div id="write-article-page">
			<Typography component="h1" className="article-heading">
				{router.query.articleId ? t('Edit your article') : t('Write an Article')}
			</Typography>
			<TuiEditor key={typeof router.query.articleId === 'string' ? router.query.articleId : 'new'} />
		</div>
	);
};

export default WriteArticle;
